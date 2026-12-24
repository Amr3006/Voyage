export default {
  serverExternalPackages: ["all-the-cities"],
  async rewrites() {
    return ["/register", "/forgot", "/login", "/profile"].map((source) => ({
      source,
      destination: "/",
    }));
  },
};
