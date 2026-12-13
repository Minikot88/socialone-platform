"""Testcontainers smoke against one new isolated container, with no host ports or volumes reused."""
import os
from time import monotonic, sleep
from uuid import uuid4

from testcontainers.core.container import DockerContainer


def main():
    if os.environ.get('SOCIALONE_CONFIRM_MARKETPLACE_TEST') != '1':
        raise SystemExit('Confirm isolated local test first')
    name = 'socialone-container-check-' + uuid4().hex[:10]
    container = DockerContainer('socialone-v4-test-redis:8.8.6').with_name(name).with_kwargs(
        network_mode='none', user='10001:10001', read_only=True,
        cap_drop=['ALL'], security_opt=['no-new-privileges:true'],
        labels={'socialone.test': 'ephemeral-container-smoke'},
    ).with_command(['redis-server', '--save', '', '--appendonly', 'no', '--bind', '127.0.0.1'])
    with container:
        deadline = monotonic() + 15
        while monotonic() < deadline:
            result = container.get_wrapped_container().exec_run(['redis-cli', '-h', '127.0.0.1', 'PING'])
            if result.exit_code == 0 and result.output.strip() == b'PONG':
                print('PASS Testcontainers isolated Redis PONG, no network/host ports; only this new container is removed')
                break
            sleep(0.2)
        else:
            raise AssertionError('Ephemeral Redis failed readiness')


if __name__ == '__main__':
    main()
