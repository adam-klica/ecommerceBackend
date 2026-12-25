const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const validator = require("validator");
const User = require("../model/User");
const { sendEmail } = require("../config/email");
const { generateToken, tokenForVerify } = require("../utils/token");
const { secret } = require("../config/secret");

/**
 * @route   POST /api/v1/users/register
 * @desc    Register a new user with role (buyer, seller, or admin)
 * @access  Public
 */
exports.registerWithRole = async (req, res, next) => {
  try {
    const {
      name,
      email,
      password,
      role = "buyer",
      phone = "123",
      address = "Default",
    } = req.body;

    // Validate required fields
    if (!name || !email || !password) {
      return res.status(400).json({
        status: "fail",
        message: "Name, email, and password are required",
      });
    }

    // Validate email format
    if (!validator.isEmail(email)) {
      return res.status(400).json({
        status: "fail",
        message: "Please provide a valid email address",
      });
    }

    // Validate role
    const validRoles = ["buyer", "seller", "admin"];
    const userRole = role.toLowerCase();
    if (!validRoles.includes(userRole)) {
      return res.status(400).json({
        status: "fail",
        message: "Invalid role. Must be either 'buyer', 'seller', or 'admin'",
      });
    }

    // Sigurnost: ulogu "admin" moze dodijeliti samo prijavljeni admin (javna registracija ne moze)
    if (userRole === "admin") {
      let jeAdmin = false;
      try {
        const t = req.headers?.authorization?.split(" ")?.[1];
        const dec = jwt.verify(t, secret.token_secret);
        const kor = await User.findById(dec._id || dec.id);
        jeAdmin = !!kor && kor.role === "admin";
      } catch (e) {
        jeAdmin = false;
      }
      if (!jeAdmin) {
        return res.status(403).json({
          status: "fail",
          message: "Admin role can only be assigned by an administrator",
        });
      }
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({
        status: "fail",
        message: "Email already exists",
      });
    }

    // Create new user
    const newUser = new User({
      name,
      email,
      password,
      role: userRole,
      phone: phone || undefined,
      address: address || undefined,
      status: "active", // or "inactive" if email verification is required
    });

    // Hash password and save user
    await newUser.save();

    // Generate JWT token
    const token = generateToken(newUser);

    // Prepare user data for response (exclude sensitive data)
    const userData = {
      _id: newUser._id,
      name: newUser.name,
      email: newUser.email,
      role: newUser.role,
      phone: newUser.phone,
      address: newUser.address,
    };

    res.status(201).json({
      status: "success",
      message: "User registered successfully",
      data: {
        user: userData,
        token,
      },
    });
  } catch (error) {
    next(error);
  }
};

// register user
// sign up
exports.signup = async (req, res, next) => {
  try {
    const user = await User.findOne({ email: req.body.email });
    if (user) {
      res.send({ status: "failed", message: "Email already exists" });
    } else {
      // role i status se NE primaju iz tijela zahtjeva
      const { role: _r, status: _s, ...bezUloge } = req.body || {};
      const saved_user = await User.create(bezUloge);
      const token = saved_user.generateConfirmationToken();

      await saved_user.save({ validateBeforeSave: false });

      const mailData = {
        from: secret.email_user,
        to: `${req.body.email}`,
        subject: "Email Activation",
        subject: "Verify Your Email",
        html: `<h2>Hello ${req.body.name}</h2>
  
          <p>This link will expire in <strong> 10 minute</strong>.</p>
  
          <p style="margin-bottom:20px;">Click this link for active your account</p>
  
          <a href="${secret.client_url}/email-verify/${token}" style="background:#0989FF;color:white;border:1px solid #0989FF; padding: 10px 15px; border-radius: 4px; text-decoration:none;">Verify Account</a>
  
  
          <p style="margin-bottom:0px;">Thank you</p>
           `,
      };
      const message = "Please check your email to verify!";
      sendEmail(mailData, res, message);
    }
  } catch (error) {
    next(error);
  }
};

/**
 * 1. Check if Email and password are given
 * 2. Load user with email
 * 3. if not user send res
 * 4. compare password
 * 5. if password not correct send res
 * 6. check if user is active
 * 7. if not active send res
 * 8. generate token
 * 9. send user and token
 */
module.exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(401).json({
        status: "fail",
        error: "Please provide your credentials",
      });
    }

    // Check if user exists in User collection
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(401).json({
        status: "fail",
        error: "No user found. Please create an account",
      });
    }

    const isPasswordValid = user.comparePassword(password, user.password);

    if (!isPasswordValid) {
      return res.status(403).json({
        status: "fail",
        error: "Password is not correct",
      });
    }

    if (user.status != "active") {
      return res.status(401).json({
        status: "fail",
        error: "Your account is not active yet.",
      });
    }

    const token = generateToken(user);

    const { password: pwd, ...others } = user.toObject();

    res.status(200).json({
      status: "success",
      message: "Successfully logged in",
      data: {
        user: others,
        token,
      },
    });
  } catch (error) {
    next(error);
  }
};

// confirmEmail
exports.confirmEmail = async (req, res, next) => {
  try {
    const { token } = req.params;
    const user = await User.findOne({ confirmationToken: token });

    if (!user) {
      return res.status(403).json({
        status: "fail",
        error: "Invalid token",
      });
    }

    const expired = new Date() > new Date(user.confirmationTokenExpires);

    if (expired) {
      return res.status(401).json({
        status: "fail",
        error: "Token expired",
      });
    }

    user.status = "active";
    user.confirmationToken = undefined;
    user.confirmationTokenExpires = undefined;

    await user.save({ validateBeforeSave: false });

    const accessToken = generateToken(user);

    const { password: pwd, ...others } = user.toObject();

    res.status(200).json({
      status: "success",
      message: "Successfully activated your account.",
      data: {
        user: others,
        token: accessToken,
      },
    });
  } catch (error) {
    next(error);
  }
};

// forgetPassword
exports.forgetPassword = async (req, res, next) => {
  try {
    const { verifyEmail } = req.body;
    const user = await User.findOne({ email: verifyEmail });
    if (!user) {
      return res.status(404).send({
        message: "User Not found with this email!",
      });
    } else {
      const token = tokenForVerify(user);
      const body = {
        from: secret.email_user,
        to: `${verifyEmail}`,
        subject: "Password Reset",
        html: `<h2>Hello ${verifyEmail}</h2>

        <p>This link will expire in <strong> 10 minute</strong>.</p>

        <p style="margin-bottom:20px;">Click this link for reset your password</p>

        <a href=${secret.client_url}/forget-password/${token} style="background:#0989FF;color:white;border:1px solid #0989FF; padding: 10px 15px; border-radius: 4px; text-decoration:none;">Reset Password</a>


        <p style="margin-bottom:0px;">Thank you</p>
        `,
      };
      user.confirmationToken = token;
      const date = new Date();
      date.setDate(date.getDate() + 1);
      user.confirmationTokenExpires = date;
      await user.save({ validateBeforeSave: false });
      const message = "Please check your email to reset password!";
      sendEmail(body, res, message);
    }
  } catch (error) {
    next(error);
  }
};

// confirm-forget-password
exports.confirmForgetPassword = async (req, res, next) => {
  try {
    const { token, password } = req.body;
    const user = await User.findOne({ confirmationToken: token });

    if (!user) {
      return res.status(403).json({
        status: "fail",
        error: "Invalid token",
      });
    }

    const expired = new Date() > new Date(user.confirmationTokenExpires);

    if (expired) {
      return res.status(401).json({
        status: "fail",
        error: "Token expired",
      });
    } else {
      const newPassword = bcrypt.hashSync(password);
      await User.updateOne(
        { confirmationToken: token },
        { $set: { password: newPassword, status: "active" } }
      );

      user.confirmationToken = undefined;
      user.confirmationTokenExpires = undefined;

      await user.save({ validateBeforeSave: false });

      res.status(200).json({
        status: "success",
        message: "Password reset successfully",
      });
    }
  } catch (error) {
    next(error);
  }
};

// change password
exports.changePassword = async (req, res, next) => {
  try {
    const { email, password, googleSignIn, newPassword } = req.body || {};
    const user = await User.findOne({ email: email });
    // Check if the user exists
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    // izmjena je dozvoljena samo za vlasnika naloga (verifyToken postavlja req.user)
    if (String(req.user?._id || req.user?.id || "") !== String(user._id)) {
      return res.status(403).json({ message: "Not allowed to change this password" });
    }
    if (googleSignIn) {
      const hashedPassword = bcrypt.hashSync(newPassword);
      await User.updateOne({ email: email }, { password: hashedPassword });
      return res.status(200).json({ message: "Password changed successfully" });
    }
    if (!bcrypt.compareSync(password, user?.password)) {
      return res.status(401).json({ message: "Incorrect current password" });
    } else {
      const hashedPassword = bcrypt.hashSync(newPassword);
      await User.updateOne({ email: email }, { password: hashedPassword });
      res.status(200).json({ message: "Password changed successfully" });
    }
  } catch (error) {
    next(error);
  }
};

// update a profile
exports.updateUser = async (req, res, next) => {
  try {
    const userId = req.params.id;
    // samo vlasnik naloga ili admin (verifyToken postavlja req.user)
    const meId = String(req.user?._id || req.user?.id || "");
    if (meId !== String(userId)) {
      const trazilac = meId ? await User.findById(meId) : null;
      if (!trazilac || trazilac.role !== "admin") {
        return res.status(403).json({ status: "fail", message: "Not allowed to update this account" });
      }
    }
    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        status: "fail",
        message: "User not found",
      });
    }

    // Check if email is being changed and if it already exists
    if (req.body.email && req.body.email !== user.email) {
      const existingUser = await User.findOne({
        email: req.body.email.toLowerCase(),
      });
      if (existingUser && existingUser._id.toString() !== userId) {
        return res.status(400).json({
          status: "fail",
          message: "Email already in use by another account",
        });
      }
    }

    // Update only provided fields
    if (req.body.name !== undefined) {
      user.name = req.body.name;
    }
    if (req.body.email !== undefined) {
      user.email = req.body.email.toLowerCase().trim();
    }
    if (req.body.phone !== undefined) {
      // Set phone, but don't set contactNumber if phone doesn't validate as mobile
      user.phone = req.body.phone || null;
      // Only set contactNumber if phone is a valid mobile number
      if (req.body.phone && validator.isMobilePhone(req.body.phone)) {
        user.contactNumber = req.body.phone;
      } else if (req.body.phone) {
        // If phone is provided but not valid mobile, clear contactNumber
        user.contactNumber = undefined;
      }
    }
    if (req.body.address !== undefined) {
      user.address = req.body.address;
    }
    if (req.body.bio !== undefined) {
      user.bio = req.body.bio;
    }
    if (req.body.imageURL !== undefined) {
      user.imageURL = req.body.imageURL;
    }

    // Validate before saving
    try {
      const updatedUser = await user.save();
      const token = generateToken(updatedUser);
      res.status(200).json({
        status: "success",
        message: "Successfully updated profile",
        data: {
          user: updatedUser,
          token,
        },
      });
    } catch (validationError) {
      // Handle Mongoose validation errors
      if (validationError.name === "ValidationError") {
        const errors = Object.values(validationError.errors).map(
          (err) => err.message
        );
        return res.status(400).json({
          status: "fail",
          message: "Validation error",
          errors: errors,
        });
      }
      // Handle duplicate key error (unique constraint)
      if (validationError.code === 11000) {
        const field = Object.keys(validationError.keyPattern)[0];
        return res.status(400).json({
          status: "fail",
          message: `${field} already exists`,
        });
      }
      throw validationError;
    }
  } catch (error) {
    next(error);
  }
};

// signUpWithProvider
exports.signUpWithProvider = async (req, res, next) => {
  try {
    // Google ID token se provjerava kod Googlea (potpis, istek); bez toga bi se moglo prijaviti kao bilo ko
    let user;
    try {
      const gr = await fetch("https://oauth2.googleapis.com/tokeninfo?id_token=" + encodeURIComponent(req.params.token));
      if (!gr.ok) return res.status(401).json({ status: "fail", message: "Invalid Google token" });
      user = await gr.json();
    } catch (e) {
      return res.status(503).json({ status: "fail", message: "Google verification unavailable" });
    }
    if (!user || !user.email || String(user.email_verified) !== "true") {
      return res.status(401).json({ status: "fail", message: "Invalid Google token" });
    }
    const isAdded = await User.findOne({ email: user.email });
    if (isAdded) {
      const token = generateToken(isAdded);
      res.status(200).send({
        status: "success",
        data: {
          token,
          user: {
            _id: isAdded._id,
            name: isAdded.name,
            email: isAdded.email,
            address: isAdded.address,
            phone: isAdded.phone,
            imageURL: isAdded.imageURL,
            googleSignIn: true,
          },
        },
      });
    } else {
      const newUser = new User({
        name: user.name,
        email: user.email,
        imageURL: user.picture,
        status: "active",
      });

      const signUpUser = await newUser.save();

      const token = generateToken(signUpUser);
      res.status(200).send({
        status: "success",
        data: {
          token,
          user: {
            _id: signUpUser._id,
            name: signUpUser.name,
            email: signUpUser.email,
            imageURL: signUpUser.imageURL,
            googleSignIn: true,
          },
        },
      });
    }
  } catch (error) {
    next(error);
  }
};
