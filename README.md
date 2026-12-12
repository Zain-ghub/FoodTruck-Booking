# FoodTruck-Booking

[![CI](https://github.com/Zain-ghub/FoodTruck-Booking/actions/workflows/ci.yml/badge.svg)](https://github.com/Zain-ghub/FoodTruck-Booking/actions/workflows/ci.yml)

A booking platform for a food truck business. Customers request the truck to come to any location (for example a parking lot), and the owner reviews each request, confirming or declining it from a protected admin dashboard that updates in real time.

Built for a local burger joint and as a portfolio project. Work in progress.

## Features

**Customers**
- Public menu grouped by category (unavailable items are hidden)
- Booking form with client-side and server-side validation (required fields, phone and email format, guest limit, future dates only)

**Owner (admin)**
- JWT login backed by ASP.NET Core Identity
- Bookings dashboard with Confirm and Decline actions
- Live updates: new bookings appear on the dashboard instantly through SignalR
- Admin menu endpoints (list, add, edit, delete) behind authentication

**Platform**
- Event-driven processing: every new booking is published to Kafka (`booking-created` topic) and handled by a separate consumer service
- Docker Compose setup for the API, SQL Server, Kafka, and the consumer
- CI with GitHub Actions: builds and tests the .NET solution and builds the Angular app

## How a booking flows through the system

1. The Angular booking form validates the input and sends `POST /api/bookings`.
2. The API validates the DTO, and `BookingService` saves the booking with EF Core (status "Pending").
3. The API pushes a `bookingCreated` message through SignalR to connected admins.
4. The API publishes a `BookingCreatedEvent` to Kafka, keyed by the booking id.
5. `Burgers.Consumer`, a separate worker service in its own consumer group, reads the event and processes it (currently by logging it, as a stand-in for notifying the owner), then commits its offset.

Notifications are side effects: if SignalR or Kafka fails, the booking is still saved and the failure is logged.

## Tech stack

| Area | Technologies |
| --- | --- |
| Backend | ASP.NET Core Web API (.NET 8), Entity Framework Core (Code First), SQL Server |
| Auth | ASP.NET Core Identity, JWT bearer tokens (also used for the SignalR connection) |
| Messaging and real time | Apache Kafka (Confluent.Kafka), SignalR |
| API design | DTOs, custom validation attribute, global exception handler (`IExceptionHandler`), CORS policy, Swagger |
| Frontend | Angular (standalone components, Reactive Forms, RxJS, HTTP interceptor, route guard), TypeScript |
| Testing and CI | xUnit, FluentAssertions, EF Core in-memory provider, GitHub Actions |
| Infrastructure | Docker, Docker Compose |

## Architecture

| Project | Purpose |
| --- | --- |
| `Burgers.Core` | Models, service interfaces, events, shared validation. No dependencies. |
| `Burgers.Data` | `BurgersContext`, migrations, service implementations. |
| `Burgers.Api` | REST API: controllers, DTOs, authentication, SignalR hub, Kafka producer, error handling. |
| `Burgers.Consumer` | Worker service that consumes booking events from Kafka. |
| `Burgers` | The original Razor Pages app (first version of the UI, still working). |
| `Burgers.Tests` | Unit tests for the booking and menu services. |
| `foodtruck-client` | Angular single-page app that talks to the API. |

Services are registered through interfaces with dependency injection, so the API and the Razor app share the same business logic.

## API overview

| Method | Route | Access |
| --- | --- | --- |
| GET | `/api/menu` | Public |
| POST | `/api/bookings` | Public |
| POST | `/api/auth/login` | Public |
| GET | `/api/bookings` | Admin |
| POST | `/api/bookings/{id}/confirm` | Admin |
| POST | `/api/bookings/{id}/decline` | Admin |
| GET, POST | `/api/admin/menu` | Admin |
| GET, PUT, DELETE | `/api/admin/menu/{id}` | Admin |
| WebSocket | `/hubs/bookings` | Admin |

Swagger UI is available at `/swagger` in Development, with an Authorize button for the JWT.

## Run with Docker

Prerequisites: Docker Desktop and Node.js (LTS, for the Angular client).

1. Copy `.env.example` to `.env` and fill in the values (the `.env` file is git-ignored).
2. From the repo root, run `docker compose up --build`. This starts SQL Server, Kafka, the API on `http://localhost:5077`, and the consumer. The API applies migrations and creates the admin account on first start.
3. Open `http://localhost:5077/swagger` and log in with the admin from your `.env`.
4. Start the client:
   ```
   cd foodtruck-client
   npm install
   npm start
   ```
   Open `http://localhost:4200`.
5. Watch the consumer react to bookings: `docker compose logs -f consumer`.

Create the Kafka topic once with three partitions (it is also auto-created with the broker's default settings on first publish):
```
docker compose exec kafka /opt/kafka/bin/kafka-topics.sh --create --topic booking-created --partitions 3 --bootstrap-server kafka:9092
```

## Run locally without Docker

Prerequisites: .NET 8 SDK, SQL Server LocalDB, and Kafka (the compose file's `kafka` service works: `docker compose up -d kafka`).

1. Set the API secrets:
   ```
   dotnet user-secrets set "Jwt:Key" "<a random string of 32+ characters>" --project Burgers.Api
   dotnet user-secrets set "Admin:Email" "<admin email>" --project Burgers.Api
   dotnet user-secrets set "Admin:Password" "<a strong password>" --project Burgers.Api
   dotnet user-secrets set "Kafka:BootstrapServers" "localhost:9094" --project Burgers.Api
   ```
2. Create the database: `dotnet ef database update --project Burgers.Data --startup-project Burgers.Api`
3. Start the API (`dotnet run --project Burgers.Api`) and, in another terminal, the consumer (`dotnet run --project Burgers.Consumer`).
4. Only one API instance can use port 5077 at a time, so stop the Docker `api` service first (`docker compose stop api`) if it is running.

## Roadmap

- Angular admin screen for menu management (the API endpoints already exist)
- Admin list sorted with pending and newest bookings first
- UTC handling for booking dates
- Deployment to a public host
