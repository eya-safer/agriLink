import { serializeUser } from "../auth/authService.js";
import {
  getUserProfile,
  listUserNotifications,
  markUserNotificationRead,
  updateUserProfile
} from "./commonService.js";

export async function getProfile(req, res, next) {
  try {
    const user = await getUserProfile(req.user._id);
    return res.json({ data: { user: serializeUser(user) } });
  } catch (error) {
    return next(error);
  }
}

export async function updateProfile(req, res, next) {
  try {
    const user = await updateUserProfile(req.user._id, req.user.role, req.body);
    return res.json({ data: { user: serializeUser(user) } });
  } catch (error) {
    return next(error);
  }
}

export async function getNotifications(req, res, next) {
  try {
    const data = await listUserNotifications(req.user._id, req.query);
    return res.json({ data });
  } catch (error) {
    return next(error);
  }
}

export async function markNotificationRead(req, res, next) {
  try {
    const data = await markUserNotificationRead(req.user._id, req.params.notificationId);
    return res.json({ data });
  } catch (error) {
    return next(error);
  }
}
