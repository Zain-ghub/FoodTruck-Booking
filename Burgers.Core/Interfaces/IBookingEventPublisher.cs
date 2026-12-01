using Burgers.Models;


namespace Burgers.Core.Interfaces
{
    public interface IBookingEventPublisher
    {
        Task PublishBookingCreatedAsync(Booking booking);
    }
}
