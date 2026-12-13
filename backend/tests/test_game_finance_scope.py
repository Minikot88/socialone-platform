import game_topup


class Result:
    def __init__(self, rows=(), scalar=None):
        self.rows = rows
        self.scalar_value = scalar

    def fetchone(self):
        return (self.scalar_value,)

    def __iter__(self):
        return iter(self.rows)


class FinanceProjectionDb:
    def execute(self, query, params=()):
        sql = str(query)
        if "FROM game_orders WHERE mode='MOCK'" in sql:
            return Result()
        if 'FROM game_provider_ledger l' in sql:
            assert "o.mode='OBSERVED'" in sql
            return Result([{'kind': 'debit', 'amount': '7.125'}, {'kind': 'refund', 'amount': '1.000'}])
        if "kind='game_refund'" in sql:
            return Result(scalar=0)
        raise AssertionError(f'Unexpected query: {sql}')


def test_provider_finance_is_observed_only_and_explicitly_qa_labeled():
    totals = game_topup.finance_totals(FinanceProjectionDb())

    assert totals['provider_debit_thb'] == '7.125'
    assert totals['provider_refund_thb'] == '1.000'
    assert totals['provider_ledger_scope'] == 'OBSERVED_QA_TEST_ONLY'
