// store/store.ts
import { configureStore } from "@reduxjs/toolkit";
import apiAuthReducer from "./auth/authSlice";
import bookingReducer from "./bookings/bookingSlice";
import conversationReducer from "./conversations/conversationSlice";
import customerReducer from "./customer/customerSlice";
import homeReducer from "./home/homeSlice";
import jobReducer from "./jobs/jobSlice";
import profileReducer from "./profile/profileSlice";
import authReducer from "./users/userSlice";
import workerReducer from "./workers/workerSlice";

export const store = configureStore({
  reducer: {
    apiAuth: apiAuthReducer,
    bookings: bookingReducer,
    conversations: conversationReducer,
    customer: customerReducer,
    home: homeReducer,
    jobs: jobReducer,
    profile: profileReducer,
    auth: authReducer,
    worker: workerReducer,
  },
  middleware: (getDefaultMiddleware) => getDefaultMiddleware(),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
