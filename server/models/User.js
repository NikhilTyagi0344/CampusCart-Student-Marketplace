import mongoose from 'mongoose';
import bcrypt from 'bcrypt';

/**
 * User schema representing campus students and platform administrators.
 * Passwords are automatically hashed via bcrypt before persistence, and sensitive
 * fields are excluded from default queries using `select: false`.
 */
const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Full name must be at least 2 characters'],
      maxlength: [80, 'Full name cannot exceed 80 characters'],
    },
    email: {
      type: String,
      required: [true, 'College email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address'],
    },
    rollNumber: {
      type: String,
      trim: true,
      uppercase: true,
      unique: true,
      sparse: true,
    },
    branch: {
      type: String,
      trim: true,
      default: 'Computer Science & Engineering',
    },
    academicYear: {
      type: String,
      enum: ['1st Year', '2nd Year', '3rd Year', '4th Year', 'Postgraduate', 'Administration'],
      default: '2nd Year',
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters'],
      select: false,
    },
    role: {
      type: String,
      enum: ['student', 'admin'],
      default: 'student',
      index: true,
    },
    avatar: {
      type: String,
      default: '',
    },
    bio: {
      type: String,
      trim: true,
      maxlength: [300, 'Bio cannot exceed 300 characters'],
      default: '',
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
    hostelOrBlock: {
      type: String,
      trim: true,
      default: 'Main Campus',
    },
    isSuspended: {
      type: Boolean,
      default: false,
      index: true,
    },
    suspensionReason: {
      type: String,
      default: '',
    },
    ratingAverage: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    ratingCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    recentlyViewed: [
      {
        product: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Product',
        },
        viewedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    searchHistory: {
      type: [String],
      default: [],
    },
    blockedUsers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    notificationPreferences: {
      priceDrops: { type: Boolean, default: true },
      orderUpdates: { type: Boolean, default: true },
      messages: { type: Boolean, default: true },
      offers: { type: Boolean, default: true },
    },
    lastLoginAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

// Hash password only when modified to avoid double-hashing on profile updates
userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) {
    return next();
  }
  const saltRounds = process.env.NODE_ENV === 'test' ? 6 : 10;
  this.password = await bcrypt.hash(this.password, saltRounds);
  next();
});

// Constant-time bcrypt password verification
userSchema.methods.comparePassword = async function comparePassword(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Strip password whenever user document is serialized to JSON
userSchema.methods.toJSON = function sanitizeUser() {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

const User = mongoose.model('User', userSchema);
export default User;
