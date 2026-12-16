import cs from "cookie-session";

export const cookieSessionOpts: CookieSessionInterfaces.CookieSessionOptions = {
  secret: process.env.SESSION_SECRET,
  secure: process.env.NODE_ENV === "production",
  httpOnly: true,
  sameSite: "lax",
  maxAge: 1000 * 60 * 60 * 24,
};
