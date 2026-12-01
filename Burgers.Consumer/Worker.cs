using Burgers.Core.Events;
using Confluent.Kafka;
using System.Text.Json;

namespace Burgers.Consumer
{
    public class Worker : BackgroundService
    {
        private readonly ILogger<Worker> _logger;
        private readonly IConfiguration _config;

        public Worker(ILogger<Worker> logger, IConfiguration cong )
        {
            _logger = logger;
            _config = cong;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            await Task.Yield();
            var consumerConfig = new ConsumerConfig { BootstrapServers =  _config["Kafka:BootstrapServers"] , GroupId = _config["Kafka:GroupId"] , AutoOffsetReset = AutoOffsetReset.Earliest , EnableAutoCommit = false };

            using var consumer = new ConsumerBuilder<string,string>(consumerConfig).Build();

            consumer.Subscribe("booking-created");
            try
            {
                while (!stoppingToken.IsCancellationRequested)
                {
                    try
                    {
                        var result = consumer.Consume(stoppingToken);
                    
                    
                    var bookingEvent = JsonSerializer.Deserialize<BookingCreatedEvent>(result.Message.Value);

                    _logger.LogInformation($"New booking {bookingEvent!.Id} from {bookingEvent!.CustomerName} (partition {result.Partition}, offset {result.Offset})");

                    consumer.Commit(result);
                    }
                    catch (ConsumeException ex) { _logger.LogError(ex , "Consume exception triggered"); }
                    catch (JsonException ex) { _logger.LogError(ex ,"Json exception triggered"); }
                }
            } catch (OperationCanceledException) {  }
            finally { consumer.Close(); }
        }
    }
}
