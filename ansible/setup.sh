#!/usr/bin/env bash
set -euo pipefail

if [ -z "${VIRTUAL_ENV:-}" ]; then
  echo "Activate your Python virtualenv first (see README.md)." >&2
  exit 1
fi

pip install --upgrade pip
pip install ansible google-auth requests
ansible-galaxy collection install google.cloud

ansible --version
ansible-galaxy collection list google.cloud
