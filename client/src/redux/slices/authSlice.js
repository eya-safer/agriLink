import { createSlice } from "@reduxjs/toolkit";

const token = localStorage.getItem("agrilink_token");

const authSlice = createSlice({
  name: "auth",
  initialState: {
    token,
    user: null,
    role: null,
    status: token ? "checking" : "anonymous"
  },
  reducers: {
    setCredentials(state, action) {
      state.token = action.payload.token;
      state.user = action.payload.user;
      state.role = action.payload.user.role;
      state.status = "authenticated";
    },
    setCurrentUser(state, action) {
      state.user = action.payload;
      state.role = action.payload.role;
      state.status = "authenticated";
    },
    clearCredentials(state) {
      state.token = null;
      state.user = null;
      state.role = null;
      state.status = "anonymous";
    }
  }
});

export const { setCredentials, setCurrentUser, clearCredentials } = authSlice.actions;
export default authSlice.reducer;
