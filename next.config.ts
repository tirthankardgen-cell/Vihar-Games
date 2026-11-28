import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  async headers() {
    return [
      {
        source: "/api/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex" }],
      },
      {
        source: "/:gameId(chess|tic-tac-toe|carrom|paperwing|sudoku|dune-dash|monsoon-blocks|silk-trail|lantern-logic|mosaic-shift|connect-four|checkers|reversi|billiards|ludo|snakes-and-ladders|minesweeper|memory-match|prism-paths|crate-courtyard|tide-turn|pebble-solitaire|rangoli-loops|orbit-breaker)/play",
        headers: [{ key: "Content-Security-Policy", value: "frame-ancestors 'self' https://vihar.online" }],
      },
    ];
  },
};

export default nextConfig;
