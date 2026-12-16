# Runtime image for self-hosting (VPS). The site is built OUTSIDE the image (GitHub Actions runs `next build`, see
# .github/workflows/deploy.yml), so no secret ever lands in an image layer: this file only copies the standalone output.
FROM node:22-bookworm-slim
WORKDIR /app
LABEL org.opencontainers.image.source="https://github.com/Papitiery-lab/onediff"
# The heap stays under the 2500 MB the container may use (deploy/docker-compose.yml): Node then collects garbage instead of being killed.
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0 NEXT_TELEMETRY_DISABLED=1 NODE_OPTIONS=--max-old-space-size=2048
# Copied with the right owner at once: a separate `chown -R` would store every file a second time in a new layer.
COPY --chown=node:node .next/standalone ./
COPY --chown=node:node .next/static ./.next/static
COPY --chown=node:node public ./public
RUN mkdir -p .next/cache && chown node:node .next/cache
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s CMD node -e "fetch('http://127.0.0.1:3000/robots.txt').then(r=>process.exit(r.status<500?0:1)).catch(()=>process.exit(1))" || exit 1
CMD ["node", "server.js"]
