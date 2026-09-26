// email is deliberately excluded: changing it should go through the
// send/verify-email-otp flow so isEmailVerified stays accurate, not a
// blind overwrite here.
export type UpdateUserInput = {
  firstName?: string;
  lastName?: string;
  phone?: string;
};
