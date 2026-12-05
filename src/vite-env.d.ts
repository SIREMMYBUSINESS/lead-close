/// <reference types="vite/client" />
const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;

const g = await fetch(`${apiBaseUrl}, {
  method: "GET",
});
