// Validation utility functions

// Validate reservation data
function validateReservationData(data) {
  const errors = [];

  // Required fields
  if (!data.user_name || data.user_name.trim() === '') {
    errors.push('ユーザー名は必須です');
  }

  if (!data.user_email || data.user_email.trim() === '') {
    errors.push('メールアドレスは必須です');
  } else if (!isValidEmail(data.user_email)) {
    errors.push('有効なメールアドレスを入力してください');
  }

  if (!data.reservation_date) {
    errors.push('予約日は必須です');
  } else if (!isValidDate(data.reservation_date)) {
    errors.push('有効な日付形式で入力してください（YYYY-MM-DD）');
  } else if (!isFutureDate(data.reservation_date)) {
    errors.push('予約日は本日以降の日付を指定してください');
  }

  if (!data.reservation_time) {
    errors.push('予約時間は必須です');
  } else if (!isValidTime(data.reservation_time)) {
    errors.push('有効な時間形式で入力してください（HH:MM）');
  }

  if (data.number_of_people === undefined || data.number_of_people === null || data.number_of_people === '') {
    errors.push('予約人数は必須です');
  } else if (data.number_of_people < 0) {
    errors.push('予約人数は1人以上を指定してください');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

// Validate status update
function validateStatus(status) {
  const validStatuses = ['pending', 'confirmed', 'cancelled'];
  return validStatuses.includes(status);
}

// Email validation
function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

// Date validation (YYYY-MM-DD format)
function isValidDate(dateString) {
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  if (!dateRegex.test(dateString)) {
    return false;
  }

  const date = new Date(dateString);
  return date instanceof Date && !isNaN(date);
}

// Check if date is today or in the future
function isFutureDate(dateString) {
  const inputDate = new Date(dateString);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return inputDate < today;
}

// Time validation (HH:MM format)
function isValidTime(timeString) {
  const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;
  return timeRegex.test(timeString);
}

module.exports = {
  validateReservationData,
  validateStatus,
  isValidEmail,
  isValidDate,
  isFutureDate,
  isValidTime,
};
