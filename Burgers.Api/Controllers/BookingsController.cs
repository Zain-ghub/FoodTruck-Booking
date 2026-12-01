using Burgers.Api.DTOs;
using Burgers.Api.Hubs;
using Burgers.Core.Interfaces;
using Burgers.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using Microsoft.Extensions.Logging;
namespace Burgers.Api.Controllers
{
    [ApiController]
    [Route("api/bookings")]
    public class BookingsController : ControllerBase
    {

        private readonly IBookingEventPublisher _publisher ;
        private readonly IBookingService _bookingService;
        private readonly IHubContext<BookingsHub> _hubContext;
        private readonly ILogger<BookingsController> _logger;

        public BookingsController(IBookingService bookingservice, IHubContext<BookingsHub> hubContext , IBookingEventPublisher publisher, ILogger<BookingsController> logger)
        {
            _bookingService = bookingservice;
            _hubContext = hubContext;
            _publisher = publisher;
            _logger = logger;
        }
        [HttpPost]
        public async Task<ActionResult<BookingResponseDto>> PostBooking(CreateBookingDto dto)
        {

            var entity = new Booking
            {
                CustomerName = dto.CustomerName,
                CustomerPhone = dto.CustomerPhone,
                CustomerEmail = dto.CustomerEmail,
                BookingDate = dto.BookingDate,
                NumberOfGuests = dto.NumberOfGuests,
                SpecialRequests = dto.SpecialRequests,
                Address = dto.Address,
            };
            var res = _bookingService.CreateBooking(entity);

            try
            {
                await _hubContext.Clients.All.SendAsync("bookingCreated", new {res.Id, res.CustomerName, res.BookingDate, res.Address });
            }
            catch (Exception ex) { _logger.LogError(ex, $"Failed to publish booking {res.Id} to SignalR"); }

            try
            {
                await _publisher.PublishBookingCreatedAsync(res);
            }
            catch (Exception ex) { _logger.LogError(ex , $"Failed to publish booking {res.Id} to Kafka"); }

            return Ok(new BookingResponseDto { Address = res.Address, BookingDate = res.BookingDate, Id = res.Id, Status = res.Status });
        }
        [Authorize]
        [HttpGet]
        public ActionResult<List<BookingAdminDto>> GetAllBookings()
        {
            var ent = _bookingService.GetBookings();

            var result = ent.Select( b => new BookingAdminDto {
                    Address = b.Address,
                    BookingDate = b.BookingDate,
                    Id = b.Id,
                    Status = b.Status,
                    SpecialRequests = b.SpecialRequests,
                    CustomerName = b.CustomerName,
                    CustomerPhone = b.CustomerPhone,
                    CustomerEmail = b.CustomerEmail,
                    NumberOfGuests = b.NumberOfGuests,
            }).ToList();

            return Ok(result);
        }
        [Authorize]
        [HttpPost("{id}/confirm")]
        public ActionResult ConfirmBooking(int id)
        {
            var res = _bookingService.UpdateStatus(id, "Confirmed");
            return res ? NoContent() : NotFound();
        }
        [Authorize]
        [HttpPost("{id}/decline")]
        public ActionResult DeclineBooking(int id)
        {
           var  res = _bookingService.UpdateStatus(id, "Declined");
            return res ? NoContent() : NotFound();
        }

    }

}
