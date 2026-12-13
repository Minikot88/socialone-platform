"""Exercise real SMTP transport on loopback inside the private QA recovery namespace."""
import json
import os
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1] / 'scripts/qa'))

import recover_stack as drill  # noqa: E402
from qa_buyer_redaction import reject_private  # noqa: E402


class MailDrill(drill.Cluster):
    def start(self, role, **kwargs):
        if role == 'backend':
            kwargs['env'] = (*kwargs['env'], 'SOCIALONE_RECOVERY_SMTP_PORT=2525')
        super().start(role, **kwargs)

    def check_reset(self):
        self.stage = 'smtp_and_recovery'
        for name in ('qa_buyer_smtp.py', 'qa_buyer_recovery.py'):
            self.execute('backend', 'sh', '-ec', 'umask 077; cat > "$1"', '--',
                         '/tmp/' + name, data=(HERE / name).read_bytes())
        # The application and the in-memory sink share only this clone's loopback.
        # Keep failures machine-readable without emitting the process output.
        cmd = drill.EXPORT + 'if python /tmp/qa_buyer_recovery.py; then echo 0; else echo "$?"; fi'
        raw = self.execute('backend', 'sh', '-ec', cmd)
        payload, code = raw.splitlines()
        result = json.loads(payload)
        reject_private(result)
        self.info['checks'] = result
        self.info['probe_exit'] = int(code)
        drill.check(code == b'0' and result['status'] == 'PASS', 'mail_journey')


def main():
    info = {'status': 'FAIL', 'scope': 'isolated-0027-loopback-mail', 'started': drill.now()}
    try:
        drill.check(len(sys.argv) == 1, 'arguments')
        if any(os.environ.get(k) for k in ('DOCKER_HOST', 'DOCKER_CONTEXT', 'DOCKER_TLS_VERIFY')):
            raise drill.Refused('docker_overrides')
        images, _, archive = drill.verified_inputs()
        info.update(images=images, candidate=drill.CANDIDATE, snapshot=drill.RECEIPT)
        cluster = MailDrill(images, 'mail', info)
        try:
            cluster.open()
            cluster.database(archive)
            cluster.redis(None)
            cluster.web()
            cluster.services()
            cluster.check_reset()
            before = info['state']
            after = info['after'] = cluster.state(before['max_user_id'])
            drill.check(after['users'] == before['users'] + 1, 'expected_one_new_customer')
            drill.check(after['financial_before_journey'] == before['digests']['financial']
                        and after['ledger_rows'] == before['ledger_rows'], 'unexpected_wallet_change')
            drill.check(all(after['digests'][k] == v for k, v in before['digests'].items()
                            if k != 'financial'), 'unexpected_history_change')
            cluster.services()
            cluster.stage = 'verified'
        finally:
            info['last_stage'] = cluster.stage
            cluster.cleanup()
        info['status'] = 'PASS'
    except (Exception, KeyboardInterrupt) as exc:
        info['error'] = str(exc) if isinstance(exc, drill.Refused) else type(exc).__name__
    info['finished'] = drill.now()
    print(json.dumps(info, sort_keys=True))
    return int(info['status'] != 'PASS')


if __name__ == '__main__':
    raise SystemExit(main())
