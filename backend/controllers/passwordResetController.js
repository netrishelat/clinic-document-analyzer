import {
  resetPassword,
  sendPasswordReset,
} from "../services/passwordResetService.js";

export const forgotPassword = async (req, res, next) => {
  try {
    await sendPasswordReset(req.body.email);
    res.status(200).json({
      message: "Password reset link sent to your email",
    });
  } catch (error) {
    next(error);
  }
};

export const resetPasswordFromToken = async (req, res, next) => {
  try {
    await resetPassword({
      token: req.params.token,
      newPassword: req.body.newPassword,
      confirmPassword: req.body.confirmPassword,
    });
    res.status(200).json({ message: "Password reset successfully" });
  } catch (error) {
    next(error);
  }
};
