export const PAYMENT_METHODS = [
  'Demo Card',
  'Demo QR',
  'Demo Bank Transfer',
  'Pay on Boarding',
];

export const PAYMENT_STATUSES = [
  'Pending',
  'Unpaid',
  'Paid',
  'Failed',
  'Cancelled',
  'Demo Success',
];

export function validatePassengerDetails({
  fullName = '',
  email = '',
  phone = '',
  requirePhone = false,
  seatNumbers = [],
  seatPassengerNames = [],
}) {
  const errors = {};
  const cleanName = fullName.trim();
  const cleanEmail = email.trim();
  const cleanPhone = phone.trim();

  if (cleanName.length < 2) {
    errors.fullName = 'Please enter the primary passenger full name.';
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    errors.email = 'Please enter a valid email address for your receipt and ticket.';
  }

  if (requirePhone && !/^[0-9+\-\s]{7,15}$/.test(cleanPhone)) {
    errors.phone = 'Please enter a valid contact number.';
  } else if (cleanPhone && !/^[0-9+\-\s]{7,15}$/.test(cleanPhone)) {
    errors.phone = 'Contact number must be 7–15 digits.';
  }

  if (seatNumbers.length > 1 && Array.isArray(seatPassengerNames) && seatPassengerNames.length > 0) {
    seatPassengerNames.forEach((name, idx) => {
      if (typeof name === 'string' && name.trim().length > 0 && name.trim().length < 2) {
        errors[`seat_${idx}`] = `Enter a valid name for Seat ${seatNumbers[idx] || idx + 1}.`;
      }
    });
  }

  return {
    ok: Object.keys(errors).length === 0,
    errors,
    sanitized: {
      fullName: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      seatPassengerNames: seatNumbers.map((_, i) =>
        (seatPassengerNames[i] || '').trim() || cleanName
      ),
    },
  };
}

export function calculateCheckoutTotals({
  seatFare = 0,
  seatCount = 0,
  bookingFee = 0,
  discount = 0,
}) {
  const safeFare = Math.max(0, Number(seatFare) || 0);
  const safeCount = Math.max(0, Number(seatCount) || 0);
  const safeFee = Math.max(0, Number(bookingFee) || 0);
  const safeDiscount = Math.max(0, Number(discount) || 0);
  const subtotal = Number((safeFare * safeCount).toFixed(2));
  const total = Math.max(0, Number((subtotal + safeFee - safeDiscount).toFixed(2)));

  return {
    seatFare: safeFare,
    seatCount: safeCount,
    subtotal,
    bookingFee: safeFee,
    discount: safeDiscount,
    total,
    currency: 'LKR',
  };
}

