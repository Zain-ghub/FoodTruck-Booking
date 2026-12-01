FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src

COPY Burgers.Core/Burgers.Core.csproj Burgers.Core/
COPY Burgers.Consumer/Burgers.Consumer.csproj Burgers.Consumer/
RUN dotnet restore Burgers.Consumer/Burgers.Consumer.csproj

COPY Burgers.Core/ Burgers.Core/
COPY Burgers.Consumer/ Burgers.Consumer/
RUN dotnet publish Burgers.Consumer/Burgers.Consumer.csproj -c Release -o /app/publish --no-restore

FROM mcr.microsoft.com/dotnet/runtime:8.0 AS runtime
WORKDIR /app
COPY --from=build /app/publish .
ENTRYPOINT ["dotnet", "Burgers.Consumer.dll"]