const generateOTP = () => {
  // Generate 6-digit OTP
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  console.log(`🔐 Generated OTP: ${otp}`); // For debugging
  return otp;
};

module.exports = generateOTP;