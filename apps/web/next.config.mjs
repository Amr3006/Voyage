export default {
  async rewrites() {
    return ["/register", "/forgot", "/login", "/profile"].map((source) => ({
      source,
      destination: "/",
    }));
  },
};
