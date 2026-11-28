# Simple Proxy

- [Usage](#usage)

## Usage

Follow [deployment setup](docs/deployment.md) to configure one domain and certificate. Open `https://admin.<domain>`, choose **Add proxy**, and enter a short name, target IP, and port. Open the service directly from the list. Routes survive restarts.

For development, use Node 24 or newer and OpenSSL. Run `npm ci` and `npm test`.
