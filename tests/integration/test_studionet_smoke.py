import json
import os

import pytest

from gltest import get_contract_factory
from gltest.assertions import tx_execution_succeeded
from gltest.types import TransactionHashVariant, TransactionStatus
from gltest.utils import extract_contract_address


SUPPORTED_VERDICTS = {
    "ACCEPTED",
    "DUPLICATE",
    "OUT_OF_SCOPE",
    "UNVERIFIABLE",
    "MISLEADING",
    "LOW_SIGNAL",
    "STALE",
    "NEEDS_MORE_EVIDENCE",
}


def test_real_studionet_consensus_and_finalized_frontend_shape():
    if os.getenv("RUN_STUDIONET_INTEGRATION") != "1":
        pytest.skip(
            "Set RUN_STUDIONET_INTEGRATION=1 to authorize a real StudioNet deployment and writes."
        )

    factory = get_contract_factory(contract_name="ThreadmarkKnowledge")
    deploy_receipt = factory.deploy_contract_tx(
        args=[],
        wait_transaction_status=TransactionStatus.FINALIZED,
        wait_retries=120,
    )
    assert tx_execution_succeeded(deploy_receipt), deploy_receipt
    contract = factory.build_contract(extract_contract_address(deploy_receipt))

    create_receipt = contract.create_thread(
        args=[
            "GenLayer developer capability changes",
            "Track primary-source changes that materially affect how developers build and operate GenLayer applications.",
            "Which verified GenLayer changes materially affect the developer workflow or Intelligent Contract capabilities?",
            "PROTOCOL_ECOSYSTEM",
            json.dumps(["OFFICIAL_ANNOUNCEMENT", "REPOSITORY"]),
            "2025-01-01",
            80,
            800,
            100,
        ]
    ).transact(
        wait_transaction_status=TransactionStatus.FINALIZED,
        wait_retries=120,
    )
    assert tx_execution_succeeded(create_receipt), create_receipt

    thread = contract.get_thread(args=[1]).call(
        transaction_hash_variant=TransactionHashVariant.LATEST_FINAL
    )
    assert thread["threadId"] == 1
    assert thread["status"] == "OPEN"

    finding_receipt = contract.submit_finding(
        args=[
            1,
            "https://docs.genlayer.com/developers/intelligent-contracts/features/web-access",
            "Web access in Intelligent Contracts",
            "2026-03-10",
            "OFFICIAL_ANNOUNCEMENT",
            "The official GenLayer documentation describes how Intelligent Contracts retrieve external web evidence through GenVM nondeterministic web access.",
            json.dumps(
                [
                    "GenVM exposes nondeterministic web access to Intelligent Contracts.",
                    "Validators independently execute nondeterministic contract logic during consensus.",
                ]
            ),
            "This source records a developer-facing capability relevant to live evidence retrieval and validator adjudication.",
        ]
    ).transact(
        wait_transaction_status=TransactionStatus.FINALIZED,
        wait_retries=180,
    )
    assert tx_execution_succeeded(finding_receipt), finding_receipt

    finding = contract.get_finding(args=[1]).call(
        transaction_hash_variant=TransactionHashVariant.LATEST_FINAL
    )
    assert finding["adjudication"]["verdict"] in SUPPORTED_VERDICTS
    assert 0 <= finding["adjudication"]["fidelityScore"] <= 100
    assert 0 <= finding["adjudication"]["noveltyScore"] <= 100
    assert finding["adjudicated"] is True

    totals = contract.get_protocol_stats().call(
        transaction_hash_variant=TransactionHashVariant.LATEST_FINAL
    )
    assert totals["threadCount"] == 1
    assert totals["findingCount"] == 1
