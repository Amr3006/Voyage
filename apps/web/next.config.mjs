export default {
  async rewrites() {
    return ["/register", "/forgot", "/login"].map((source) => ({
      source,
      destination: "/",
    }));
  },
};
