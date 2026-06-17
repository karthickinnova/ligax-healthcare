FROM node:22-alpine AS base
RUN corepack enable pnpm

FROM base AS deps
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json ./
COPY packages/ ./packages/
COPY apps/ligax-healthcare-ui/package.json ./apps/ligax-healthcare-ui/
RUN pnpm install --frozen-lockfile

FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/packages ./packages
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN pnpm --filter ligax-healthcare-ui build

FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs
# public/ must live next to server.js for Next.js standalone to serve it
COPY --from=builder /app/apps/ligax-healthcare-ui/public ./apps/ligax-healthcare-ui/public
COPY --from=builder --chown=nextjs:nodejs /app/apps/ligax-healthcare-ui/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/apps/ligax-healthcare-ui/.next/static ./apps/ligax-healthcare-ui/.next/static
USER nextjs
EXPOSE 8080
ENV PORT=8080
ENV HOSTNAME="0.0.0.0"
CMD ["node", "apps/ligax-healthcare-ui/server.js"]
