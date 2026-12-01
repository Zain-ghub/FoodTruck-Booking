using Burgers.Core.Interfaces;
using Burgers.Models;
using Burgers.Core.Events;
using Confluent.Kafka;
using System.Text.Json;

namespace Burgers.Api.Messaging
{
    public class KafkaBookingEventPublisher : IBookingEventPublisher
    {
        private readonly IProducer<string, string> _producer;

        private const string topic = "booking-created";

        private readonly ILogger<KafkaBookingEventPublisher> _logger;
        public KafkaBookingEventPublisher(IProducer<string, string> producer, ILogger<KafkaBookingEventPublisher> logger)
        {
            _producer = producer;
            _logger = logger;
        }

        public async Task PublishBookingCreatedAsync(Booking booking)
        {
            var bce = new BookingCreatedEvent { Id = booking.Id, CustomerName = booking.CustomerName , Address = booking.Address , BookingDate = booking.BookingDate , CreatedAt = DateTime.UtcNow };
            var json = JsonSerializer.Serialize(bce);

            var msg = new Message<string,string> { Key = booking.Id.ToString() , Value = json };

            var result = await _producer.ProduceAsync(topic, msg);

            _logger.LogInformation($"Published booking {booking.Id} to partition {result.Partition} at offset {result.Offset}");
        }

    }
}
