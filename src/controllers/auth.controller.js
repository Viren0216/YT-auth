import User from "../models/user.model.js";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import config from "../config/config.js";
import sessionModel from "../models/session.model.js";
import otpModel from "../models/otp.model.js";
import {sendEmail} from "../services/email.service.js";
import {generateOtp, getotpHtml} from "../utils/utils.js";

export const register = async (req, res) => {
  try {
    let { username, email, password } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ email, username });

    if (existingUser) {
      return res
        .status(409)
        .json({ message: "User already exists with this email or username" });
    }

    // Hash the password
    const hashPassword = crypto
      .createHash("sha256")
      .update(password)
      .digest("hex");

    // Create a new user
    const newUser = new User({
      username,
      email,
      password: hashPassword,
    });

    await newUser.save();

    const otp = generateOtp();
    const html = getotpHtml(otp);

    const otpHash = crypto.createHash("sha256").update(otp).digest("hex");

    const newOtp = await otpModel.create({
        email,
        user: newUser._id,
        otpHash
    });
    
    await sendEmail(email, "OTP Verification",`Your OTP code is ${otp}`, html );


    res.status(201).json({
      message: "User registered successfully",
      user: {
        id: newUser._id,
        username: newUser.username,
        email: newUser.email,
        verified: newUser.verified
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if(!user.verified) {
      return res.status(401).json({
        message: "Email not verified"
      })
    }

    const hashPassword = crypto
      .createHash("sha256")
      .update(password)
      .digest("hex");

    const isMatch = hashPassword === user.password;

    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const refreshToken = jwt.sign({ id: user._id }, config.jwtSecret, {
      expiresIn: "7d",
    });

    const refreshTokenHash = crypto
      .createHash("sha256")
      .update(refreshToken)
      .digest("hex");

    const session = await sessionModel.create({
      userId: user._id,
      refreshTokenHash,
      ip: req.ip,
      userAgent: req.headers["user-agent"],
    });

    const accessToken = jwt.sign(
      { id: user._id, sessionId: session._id },
      config.jwtSecret,
      {
        expiresIn: "15m",
      },
    );

    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: true,
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    res.status(200).json({
      message: "Login successful",
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
      },
      accessToken,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getMe = async (req, res) => {
  try {
    const token = req.headers.authorization?.split(" ")[1] || null;

    if (!token) {
      return res.status(401).json({ message: "No token provided" });
    }

    const decoded = jwt.verify(token, config.jwtSecret);

    const session = await sessionModel.findOne({
      _id: decoded.sessionId,
      revoke: false,
    });

    if (!session) {
      return res.status(401).json({ message: "Session revoked" });
    }

    const user = await User.findById(decoded.id);

    res.status(200).json({
      message: "user fetched successfully",
      user: {
        username: user.username,
        email: user.email,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const refreshToken = async (req, res) => {
  try {
    const refreshToken = req.cookies.refreshToken;

    if (!refreshToken) {
      return res.status(401).json({ message: "No refresh token provided" });
    }

    const decoded = jwt.verify(refreshToken, config.jwtSecret);

    const refreshTokenHash = crypto
      .createHash("sha256")
      .update(refreshToken)
      .digest("hex");

    const session = await sessionModel.findOne({
      refreshTokenHash,
      revoke: false,
    });

    if (!session) {
      return res.status(401).json({ message: "Invalid refresh token" });
    }

    const accessToken = jwt.sign({ id: decoded.id }, config.jwtSecret, {
      expiresIn: "15m",
    });

    const newRefreshToken = jwt.sign({ id: decoded.id }, config.jwtSecret, {
      expiresIn: "7d",
    });

    const newRefreshTokenHash = crypto
      .createHash("sha256")
      .update(newRefreshToken)
      .digest("hex");

    session.refreshTokenHash = newRefreshTokenHash;
    await session.save();

    res.cookie("refreshToken", newRefreshToken, {
      httpOnly: true,
      secure: true,
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    res
      .status(200)
      .json({ message: "Token refreshed successfully", accessToken });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const logout = async (req, res) => {
  try {
    const refreshToken = req.cookies.refreshToken;

    if (!refreshToken) {
      return res.status(401).json({ message: "No refresh token provided" });
    }

    const refreshTokenHash = crypto
      .createHash("sha256")
      .update(refreshToken)
      .digest("hex");

    const session = await sessionModel.findOne({
      refreshTokenHash,
      revoke: false,
    });

    if (!session) {
      return res.status(401).json({ message: "Invalid refresh token" });
    }

    session.revoke = true;
    await session.save();

    res.clearCookie("refreshToken");
    res.status(200).json({ message: "Logged out successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const logoutAll = async (req, res) => {
  try {
    const refreshToken = req.cookies.refreshToken;

    if (!refreshToken) {
      return res.status(401).json({ message: "No refresh token provided" });
    }

    const decoded = jwt.verify(refreshToken, config.jwtSecret);

    const sessions = await sessionModel.find({
      userId: decoded.id,
      revoke: false,
    });

    if (!sessions || sessions.length === 0) {
      return res.status(401).json({ message: "No active sessions found" });
    }

    await sessionModel.updateMany(
      { userId: decoded.id, revoke: false },
      { revoke: true },
    );

    res.clearCookie("refreshToken");
    res
      .status(200)
      .json({ message: "Logged out of all sessions successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const verifyEmail = async (req, res) => {
  const {email, otp}= req.query ;

  const otpHash = crypto.createHash("sha256").update(otp).digest("hex");

  const otpDoc = await otpModel.findOne({
    email,
    otpHash
  })

  if(!otpDoc) {
    return res.status(400).json({
      message: "Invalid OTP"
    })
  }

  const user = await User.findByIdAndUpdate(otpDoc.user, {
    verified: true
  })

  await otpModel.deleteMany({
    user: otpDoc.user
  })

  return res.status(200).json({
    message: "Email verified successfully",
    user: {
      username: user.username,
      email: user.email,
      verified: user.verified
    }
  })
};