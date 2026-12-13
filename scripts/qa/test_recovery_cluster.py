"""Offline tests for isolation, ownership and cleanup in the recovery rehearsal."""

import io
import json
import os
import sys
import unittest
from contextlib import redirect_stdout
from unittest.mock import call, patch

import recover_stack

CONTAINER_ID = 'a' * 64
NETWORK_ID = 'b' * 64
FOREIGN_ID = 'c' * 64
IMAGE_ID = 'sha256:' + 'd' * 64
TAG = 'e' * 32
ROLE = 'backend'
NAME = 'socialone-recovery-test'


def container_spec():
    return {
        'Id': CONTAINER_ID,
        'Name': f'/{NAME}-{ROLE}',
        'Config': {'Labels': {recover_stack.LABEL: TAG}},
        'Image': IMAGE_ID,
        'HostConfig': {
            'NetworkMode': NAME, 'PortBindings': {}, 'PublishAllPorts': False,
            'Binds': None, 'Privileged': False, 'CapAdd': None, 'CapDrop': ['ALL'],
            'ReadonlyRootfs': True,
        },
        'Mounts': [{'Type': 'tmpfs', 'Destination': '/tmp'}],
    }


def network_spec():
    return {'Id': NETWORK_ID, 'Name': NAME, 'Labels': {recover_stack.LABEL: TAG}, 'Containers': {}}


def state_row():
    return {
        **recover_stack.CHECKS,
        'digests': dict.fromkeys(('orders', 'history', 'financial', 'website', 'studio'), 'f' * 64),
    }


class RecoveryClusterTests(unittest.TestCase):
    def setUp(self):
        self.docker = self.enterContext(patch.object(recover_stack, 'docker', autospec=True))
        self.docker.side_effect = AssertionError('unexpected Docker command')
        self.read_bytes = self.enterContext(patch.object(recover_stack.Path, 'read_bytes', autospec=True))
        self.read_bytes.side_effect = AssertionError('unexpected file read')
        self.cluster = recover_stack.Cluster({ROLE: IMAGE_ID}, 'source', {})
        self.cluster.name = NAME
        self.cluster.tag = TAG
        self.cluster.ids[ROLE] = CONTAINER_ID
        self.cluster.net = NETWORK_ID

    def assert_refused(self, reason):
        return self.assertRaisesRegex(recover_stack.Refused, f'^{reason}$')

    def test_ownership_requires_full_id_exact_name_and_matching_label(self):
        for network, factory, identity, name in (
            (False, container_spec, CONTAINER_ID, f'{NAME}-{ROLE}'),
            (True, network_spec, NETWORK_ID, NAME),
        ):
            recover_stack.owned(factory(), identity, name, TAG, network)
            for field in ('short_id', 'different_id', 'name', 'label'):
                with self.subTest(network=network, field=field):
                    spec = factory()
                    requested_id = identity
                    if field == 'short_id':
                        requested_id = spec['Id'] = identity[:12]
                    elif field == 'different_id':
                        spec['Id'] = FOREIGN_ID
                    elif field == 'name':
                        spec['Name'] += '-foreign'
                    else:
                        labels = spec['Labels'] if network else spec['Config']['Labels']
                        labels[recover_stack.LABEL] = 'foreign'
                    with self.assert_refused('ownership_mismatch'):
                        recover_stack.owned(spec, requested_id, name, TAG, network)

    def test_container_requires_read_only_tmpfs_only_private_configuration(self):
        recover_stack.isolated(container_spec(), IMAGE_ID, NAME)
        bad_host_config = {
            'NetworkMode': 'host', 'PortBindings': {'8000/tcp': [{'HostPort': '18015'}]},
            'PublishAllPorts': True, 'Binds': ['/synthetic:/data'], 'Privileged': True,
            'CapAdd': ['NET_ADMIN'], 'CapDrop': [], 'ReadonlyRootfs': False,
        }
        for key, value in bad_host_config.items():
            with self.subTest(key=key):
                spec = container_spec()
                spec['HostConfig'][key] = value
                with self.assert_refused('unsafe_container'):
                    recover_stack.isolated(spec, IMAGE_ID, NAME)
        for field, value in (
            ('Image', 'sha256:' + FOREIGN_ID),
            ('Mounts', [{'Type': 'tmpfs'}, {'Type': 'bind'}]),
            ('Mounts', [{'Type': 'volume'}]),
        ):
            with self.subTest(field=field, value=value), self.assert_refused('unsafe_container'):
                recover_stack.isolated({**container_spec(), field: value}, IMAGE_ID, NAME)

    def test_cleanup_skips_unowned_container_and_never_forces_occupied_network(self):
        container = container_spec()
        container['Config']['Labels'][recover_stack.LABEL] = 'foreign'
        network = {**network_spec(), 'Containers': {FOREIGN_ID: {}}}
        self.docker.side_effect = [json.dumps([container]).encode(), json.dumps([network]).encode()]
        with self.assert_refused('network_in_use'):
            self.cluster.cleanup()
        self.assertEqual(self.docker.call_args_list, [
            call('container', 'inspect', CONTAINER_ID),
            call('network', 'inspect', NETWORK_ID),
        ])
        self.assertEqual(self.cluster.info['removed'], [])
        self.assertNotIn('cleanup_verified', self.cluster.info)

    def test_cleanup_will_not_send_a_malformed_container_id_to_docker(self):
        self.cluster.ids[ROLE] = '--all'
        self.cluster.net = None
        with self.assert_refused('incomplete_cleanup'):
            self.cluster.cleanup()
        self.docker.assert_not_called()
        self.assertNotIn('cleanup_verified', self.cluster.info)

    def test_cleanup_will_not_send_a_malformed_network_id_to_docker(self):
        self.cluster.ids.clear()
        self.cluster.net = NAME
        with self.assert_refused('network_id'):
            self.cluster.cleanup()
        self.docker.assert_not_called()

    def test_cleanup_never_removes_an_unowned_network(self):
        self.cluster.ids.clear()
        self.docker.side_effect = [json.dumps([{**network_spec(), 'Id': FOREIGN_ID}]).encode()]
        with self.assert_refused('ownership_mismatch'):
            self.cluster.cleanup()
        self.docker.assert_called_once_with('network', 'inspect', NETWORK_ID)
        self.assertNotIn('cleanup_verified', self.cluster.info)

    def test_cleanup_uses_inspected_ids_and_refuses_leftovers(self):
        self.docker.side_effect = [
            json.dumps([container_spec()]).encode(), CONTAINER_ID.encode(),
            json.dumps([network_spec()]).encode(), b'',
            FOREIGN_ID.encode(),
        ]
        with self.assert_refused('leftovers'):
            self.cluster.cleanup()
        self.assertEqual(self.docker.call_args_list, [
            call('container', 'inspect', CONTAINER_ID),
            call('container', 'rm', '--force', CONTAINER_ID),
            call('network', 'inspect', NETWORK_ID),
            call('network', 'rm', NETWORK_ID),
            call('container', 'ls', '-a', '-q', '--filter', f'label={recover_stack.LABEL}={TAG}'),
        ])
        self.assertNotIn('cleanup_verified', self.cluster.info)

    def test_main_rejects_arbitrary_cli_input_without_opening_files_or_docker(self):
        with (
            patch.object(sys, 'argv', ['recover_stack.py', '--image', 'untrusted:latest']),
            patch.object(recover_stack, 'rehearse', autospec=True) as rehearse,
            redirect_stdout(io.StringIO()) as output,
        ):
            self.assertEqual(recover_stack.main(), 1)
        report = json.loads(output.getvalue())
        self.assertEqual((report['status'], report['error']), ('FAIL', 'no_arguments_allowed'))
        self.assertNotIn('untrusted:latest', output.getvalue())
        rehearse.assert_not_called()
        self.read_bytes.assert_not_called()
        self.docker.assert_not_called()

    def test_docker_environment_overrides_fail_before_inputs_or_commands(self):
        for key in ('DOCKER_HOST', 'DOCKER_CONTEXT', 'DOCKER_TLS_VERIFY'):
            with self.subTest(key=key), patch.dict(os.environ, {key: 'unexpected'}, clear=True):
                with self.assert_refused('docker_overrides'):
                    recover_stack.rehearse({})
        self.read_bytes.assert_not_called()
        self.docker.assert_not_called()

    def test_state_validation_rejects_wrong_values_types_and_digests(self):
        recover_stack.validate_state(state_row())
        for key, value in (
            ('database', 'socialone_db'), ('differences', 1), ('pk_valid', 1), ('app_edit_ledger', True),
            ('digests', {'orders': 'f' * 64}), ('digests', {**state_row()['digests'], 'orders': 'unverified'}),
        ):
            reason = 'digest_set' if key == 'digests' else f'invariant_{key}'
            with self.subTest(key=key), self.assert_refused(reason):
                recover_stack.validate_state({**state_row(), key: value})

    def test_cluster_state_propagates_validation_failure(self):
        statement = b'SELECT synthetic_invariants;'
        self.read_bytes.side_effect = None
        self.read_bytes.return_value = statement
        self.cluster.ids['postgres'] = FOREIGN_ID
        self.docker.side_effect = [json.dumps({**state_row(), 'mismatches': 1}).encode()]

        with self.assert_refused('invariant_mismatches'):
            self.cluster.state()

        self.assertEqual(self.cluster.stage, 'invariants')
        self.read_bytes.assert_called_once_with(recover_stack.HERE / 'recovery_invariants.sql')
        self.docker.assert_called_once_with(
            'exec', '-i', FOREIGN_ID, *recover_stack.PSQL, recover_stack.DB, data=statement, optional=False,
        )


if __name__ == '__main__':
    unittest.main()
