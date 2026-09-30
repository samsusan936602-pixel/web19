#!/bin/sh
set -eu
# Remove only this migration's service override. Original vendor service/config remain intact.
rm -f /etc/systemd/system/sshd.service.d/99-asv-openssh.conf
systemctl daemon-reload
/usr/sbin/sshd -t
systemctl restart sshd
