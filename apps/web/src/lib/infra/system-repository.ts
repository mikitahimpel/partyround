export const getSessionToken = () => {
  return localStorage.getItem("sessionToken");
};

export const setSessionToken = (sessionToken: string) => {
  localStorage.setItem("sessionToken", sessionToken);
};
