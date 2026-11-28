# Implementation

The production image sets `USER 568:568` and gives that identity ownership of `/data`. Compose inherits the image user. Deployment instructions cover fresh and existing bind mounts and supplied keys. The project version is 0.3.2.

The image built successfully. Two disposable containers reported UID and GID 568. The first wrote a route and generated a CA; the second read the same route and CA fingerprint from their shared volume. All four Node tests, six Python release checks and local release configuration validation passed.
