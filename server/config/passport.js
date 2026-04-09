const passport = require("passport");
const GoogleStrategy = require("passport-google-oauth20").Strategy;
const User = require("../models/User");

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "";

passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: (process.env.SERVER_URL || "http://localhost:3000") + "/api/auth/google/callback",
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        let user = await User.findOne({ email: profile.emails[0].value });

        if (!user) {
          // Assign ADMIN role if email matches ADMIN_EMAIL env var
          const role = (ADMIN_EMAIL && profile.emails[0].value === ADMIN_EMAIL) ? "ADMIN" : "USER";

          user = await User.create({
            name: profile.displayName,
            email: profile.emails[0].value,
            avatar: profile.photos?.[0]?.value || "",
            role,
            totalXP: 0,
            level: 1,
            currentStreak: 0,
            longestStreak: 0,
          });

          if (process.env.NODE_ENV !== "production") {
            console.log(`🆕 New user: ${user.name} (${user.role})`);
          }
        }

        return done(null, user);
      } catch (error) {
        return done(error, null);
      }
    }
  )
);

passport.serializeUser((user, done) => {
  done(null, user._id);
});

passport.deserializeUser(async (id, done) => {
  try {
    const user = await User.findById(id);
    done(null, user);
  } catch (error) {
    done(error, null);
  }
});
