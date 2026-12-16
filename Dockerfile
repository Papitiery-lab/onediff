# Runtime image for self-hosting (VPS). The site is built OUTSIDE the image (GitHub Actions runs `next build`, see
# .github/workflows/deploy.yml), so no secret ever lands in an image layer: this file only copies the standalone output.
FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0 NEXT_TELEMETRY_DISABLED=1
COPY .next/standalone ./
COPY .next/static ./.next/static
COPY public ./public
RUN mkdir -p .next/cache && chown -R node:node /app
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s CMD node -e "fetch('http://127.0.0.1:3000/robots.txt').then(r=>process.exit(r.status<500?0:1)).catch(()=>process.exit(1))" || exit 1
CMD ["node", "server.js"]
