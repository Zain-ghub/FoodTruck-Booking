using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Burgers.Core.Events
{
    public class BookingCreatedEvent
    {
        public int Id { get; set; }

        public string CustomerName { get; set; }

        public string Address { get; set; }

        public DateTime BookingDate { get; set; }

        public DateTime CreatedAt { get; set; }
    }
}
