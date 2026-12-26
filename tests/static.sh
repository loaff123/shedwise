#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
mkdir "$1"
cp .nojekyll index.html studio.mjs worker.mjs engine.mjs examples.mjs draft.mjs fabric.mjs sampler.wif style.css LICENSE "$1/"
