import type { NextConfig } from "next";

import { questOptionalAbsolute, questOptionalRelative } from "./quest-optional.mjs";

const nextConfig: NextConfig = {
  // 병렬로 만드는 퀘스트 모듈이 아직 없으면 자리표시 모듈로 이어 준다(quest-optional.mjs).
  turbopack: { resolveAlias: questOptionalRelative() },
  webpack(config) {
    config.resolve.alias = { ...config.resolve.alias, ...questOptionalAbsolute() };
    return config;
  },
};

export default nextConfig;
