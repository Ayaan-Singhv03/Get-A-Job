import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { setUser } from '@/redux/authSlice';
const baseUrl = import.meta.env.VITE_BACKEND_URL || 'http://localhost:8000';
const rawBaseQuery = fetchBaseQuery({
  baseUrl: `${baseUrl.replace(/\/$/, '')}/api/v1`,
  credentials: 'include',
});
const baseQuery = async (args, context, options) => {
  const result = await rawBaseQuery(args, context, options);
  if (
    result.error?.status === 401 &&
    !['login', 'verifyEmail', 'resetPassword'].includes(context.endpoint) &&
    (context.endpoint !== 'session' || context.getState().auth.user)
  ) {
    context.dispatch(setUser(null));
    context.dispatch({ type: 'session/expired' });
  }
  return result;
};
export const api = createApi({
  reducerPath: 'api',
  baseQuery,
  tagTypes: ['Session', 'Jobs', 'Companies', 'Applications'],
  endpoints: (build) => ({
    session: build.query({ query: () => '/user/session', providesTags: ['Session'] }),
    authConfig: build.query({ query: () => '/user/auth-config' }),
    verifyEmail: build.mutation({
      query: (body) => ({ url: '/user/verify', method: 'POST', body }),
    }),
    resendConfirmation: build.mutation({
      query: (body) => ({ url: '/user/resend', method: 'POST', body }),
    }),
    forgotPassword: build.mutation({
      query: (body) => ({ url: '/user/forgot-password', method: 'POST', body }),
    }),
    resetPassword: build.mutation({
      query: (body) => ({ url: '/user/reset-password', method: 'POST', body }),
    }),
    updatePhoto: build.mutation({
      query: (body) => ({ url: '/user/photo', method: 'POST', body }),
      invalidatesTags: (result) => (result ? ['Session'] : []),
    }),
    login: build.mutation({
      query: (body) => ({ url: '/user/login', method: 'POST', body }),
      invalidatesTags: (result) => (result ? ['Session'] : []),
    }),
    signup: build.mutation({ query: (body) => ({ url: '/user/register', method: 'POST', body }) }),
    logout: build.mutation({ query: () => ({ url: '/user/logout', method: 'POST' }) }),
    updateProfile: build.mutation({
      query: (body) => ({ url: '/user/profile/update', method: 'POST', body }),
      invalidatesTags: (result) => (result ? ['Session', 'Applications'] : []),
    }),
    jobs: build.query({ query: (params) => ({ url: '/job/get', params }), providesTags: ['Jobs'] }),
    job: build.query({ query: (id) => `/job/get/${id}`, providesTags: ['Jobs', 'Applications'] }),
    recruiterJobs: build.query({
      query: (params) => ({ url: '/job/get-recruiter-job', params }),
      providesTags: ['Jobs'],
    }),
    postJob: build.mutation({
      query: (body) => ({ url: '/job/post', method: 'POST', body }),
      invalidatesTags: (result) => (result ? ['Jobs'] : []),
    }),
    companies: build.query({
      query: (params) => ({ url: '/company/get', params }),
      providesTags: ['Companies'],
    }),
    company: build.query({ query: (id) => `/company/get/${id}`, providesTags: ['Companies'] }),
    createCompany: build.mutation({
      query: (body) => ({ url: '/company/register', method: 'POST', body }),
      invalidatesTags: (result) => (result ? ['Companies'] : []),
    }),
    updateCompany: build.mutation({
      query: ({ id, body }) => ({ url: `/company/update/${id}`, method: 'POST', body }),
      invalidatesTags: (result) => (result ? ['Companies', 'Jobs'] : []),
    }),
    apply: build.mutation({
      query: (id) => ({ url: `/application/apply/${id}`, method: 'POST' }),
      invalidatesTags: (result) => (result ? ['Applications', 'Jobs'] : []),
    }),
    appliedJobs: build.query({
      query: (params) => ({ url: '/application/get', params }),
      providesTags: ['Applications'],
    }),
    applicants: build.query({
      query: ({ id, ...params }) => ({ url: `/application/${id}/applicants`, params }),
      providesTags: ['Applications'],
    }),
    updateStatus: build.mutation({
      query: ({ id, status }) => ({
        url: `/application/status/${id}/update`,
        method: 'POST',
        body: { status },
      }),
      invalidatesTags: (result) => (result ? ['Applications'] : []),
    }),
  }),
});
export const {
  useSessionQuery,
  useAuthConfigQuery,
  useVerifyEmailMutation,
  useResendConfirmationMutation,
  useForgotPasswordMutation,
  useResetPasswordMutation,
  useUpdatePhotoMutation,
  useLoginMutation,
  useSignupMutation,
  useLogoutMutation,
  useUpdateProfileMutation,
  useJobsQuery,
  useJobQuery,
  useRecruiterJobsQuery,
  usePostJobMutation,
  useCompaniesQuery,
  useCompanyQuery,
  useCreateCompanyMutation,
  useUpdateCompanyMutation,
  useApplyMutation,
  useAppliedJobsQuery,
  useApplicantsQuery,
  useUpdateStatusMutation,
} = api;
export const apiUrl = (path) => `${baseUrl.replace(/\/$/, '')}/api/v1${path}`;
export const errorMessage = (error) =>
  error?.data?.message || error?.message || 'Unable to connect. Please try again.';
