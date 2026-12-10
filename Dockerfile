FROM node:22-bookworm-slim

# Install what agents rely on at build time. On Maison the container reaches the internet
# (Maison decision 081), so an agent can install more, but what's here is quicker and always there.
# Add system tools your workspace needs here (for example, Python libraries or
# a PDF renderer), and keep the image as small as you can: it affects start-up.
WORKDIR /agent

# Python 3 and the libraries most published skills use (Maison decision 058), so a skill that runs a
# Python script works on Maison's shared runner without code of its own: PDFs (pypdf, pdfplumber,
# reportlab), Word, Excel and PowerPoint files (python-docx, openpyxl, python-pptx), data and charts
# (pandas, matplotlib) and images (Pillow).
#
# And the programs Claude Code skills often reach for (Maison decision 065): ffmpeg for video and
# audio; LibreOffice without a screen, to turn Word, Excel and PowerPoint files into PDFs and check
# how they look; pandoc to convert between document formats; git; and metric-compatible fonts, so
# documents lay out as they would on the buyer's machine.
#
# And what published skills and creators' own machines usually have (Maison decision 079, GLD-350):
# curl and wget, and Python's requests and httpx, for calling outside services; poppler (pdftoppm,
# pdftotext, pdfimages) and qpdf for PDFs, and PyMuPDF; ImageMagick, with a strict policy and a
# `magick` command like ImageMagick 7's; defusedxml and BeautifulSoup for XML and HTML. pip stays,
# so Python packages can be added.
#
# And certutil (libnss3-tools), so the runner can add the CA Maison's gateway signs with to
# Chromium's certificate store at start-up (src/main.ts, Maison decision 081).
RUN apt-get update \
  && apt-get install -y --no-install-recommends \
    python3 python3-pip \
    ffmpeg \
    libreoffice-writer-nogui libreoffice-calc-nogui libreoffice-impress-nogui \
    pandoc \
    git \
    curl wget ca-certificates libnss3-tools \
    poppler-utils qpdf \
    imagemagick \
    fonts-liberation2 fonts-dejavu-core \
  && pip3 install --no-cache-dir --break-system-packages \
    pypdf pdfplumber reportlab python-docx openpyxl python-pptx pandas matplotlib pillow \
    requests httpx defusedxml pymupdf beautifulsoup4 \
  && rm -rf /var/lib/apt/lists/* /root/.cache
COPY runner/imagemagick-policy.xml /etc/ImageMagick-6/policy.xml
COPY runner/magick /usr/local/bin/magick

# A web toolkit (Maison decision 058, GLD-267), so skills that design and build for the web can make
# and check their work: React, Motion and TypeScript to write with, esbuild to bundle, and
# Playwright with a headless Chromium to render pages and take screenshots. On the PATH, and linked
# at /work/node_modules, above each task's workspace, so imports resolve there (below).
COPY toolkit/package.json toolkit/package-lock.json /opt/maison-toolkit/
ENV PLAYWRIGHT_BROWSERS_PATH=/opt/maison-toolkit/browsers
RUN cd /opt/maison-toolkit \
  && npm ci --no-audit --no-fund \
  && npx playwright install --with-deps --only-shell chromium \
  && rm -rf /root/.npm /root/.cache /var/lib/apt/lists/* \
  && chmod -R a+rX /opt/maison-toolkit
ENV PATH=/opt/maison-toolkit/node_modules/.bin:$PATH

# The harness that drives the model (Maison decision 067): the Claude Agent SDK for Claude models,
# OpenAI's Codex SDK for OpenAI's. Left empty, both are installed, so your agent runs on whichever
# provider its settings name. Maison builds its shared runners with one each (HARNESS=claude or
# HARNESS=codex) and leaves the other's packages out: each carries a program of a few hundred MB.
ARG HARNESS=""
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund \
  && if [ "$HARNESS" = "codex" ]; then rm -rf node_modules/@anthropic-ai; fi \
  && if [ "$HARNESS" = "claude" ]; then rm -rf node_modules/@openai; fi \
  && rm -rf /root/.npm
ENV MAISON_HARNESS=$HARNESS
COPY src ./src
COPY specialist ./specialist
COPY maison.manifest.json ./

# Tasks work in /work/<task>, the same for each attempt (src/method.ts). The toolkit is linked above
# them, so imports find it by walking up and an `npm install` in a workspace adds to it rather than
# replacing it (GLD-350).
RUN mkdir -p /work && chown node /work && ln -s /opt/maison-toolkit/node_modules /work/node_modules
USER node
ENV NODE_ENV=production
# A habitual `pip install` works (into the user's site-packages), as on the creator's machine.
ENV PIP_BREAK_SYSTEM_PACKAGES=1
EXPOSE 8080
CMD ["node", "src/main.ts"]
