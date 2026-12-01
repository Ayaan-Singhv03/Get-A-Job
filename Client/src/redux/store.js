import { setupListeners } from '@reduxjs/toolkit/query';
import { configureStore, createListenerMiddleware } from '@reduxjs/toolkit';
import auth from './authSlice';
import { api } from '@/services/api';
const listener = createListenerMiddleware();
listener.startListening({
  predicate: (action) => action.type === 'session/expired',
  effect: (_action, context) => {
    context.dispatch(api.util.resetApiState());
  },
});
const store = configureStore({
  reducer: { auth, [api.reducerPath]: api.reducer },
  middleware: (getDefault) => getDefault().concat(api.middleware, listener.middleware),
});
setupListeners(store.dispatch);
export default store;
