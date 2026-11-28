
reference: https://git.lan/dev/kvmothership

- proxy https with only name, ip, port
- don't need iframe like reference

---

Write README and about pihole

edit etc-pihole/pihole.toml > dnsmasq_lines

ex)

```toml
dnsmasq_lines = [
  "address=/home.lan/192.168.0.5"
]
```