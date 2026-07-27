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
            json.dumps(["The source must document a concrete developer-facing GenLayer capability."]),
            json.dumps(["Unverifiable opinion and third-party speculation."]),
            json.dumps(["OFFICIAL_ANNOUNCEMENT", "REPOSITORY"]),
            365,
            80,
            800,
            100,
            "2030-12-31",
        ]
    ).transact(
        wait_transaction_status=TransactionStatus.FINALIZED,
        wait_retries=120,
    )
    assert tx_execution_succeeded(create_receipt), create_receipt

    thread = contract.get_thread(args=["THR-000001"]).call(
        transaction_hash_variant=TransactionHashVariant.LATEST_FINAL
    )
    assert thread["id"] == "THR-000001"
    assert thread["status"] == "OPEN"

    finding_receipt = contract.submit_finding(
        args=[
            "THR-000001",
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
            "",
        ]
    ).transact(
        wait_transaction_status=TransactionStatus.FINALIZED,
        wait_retries=180,
    )
    assert tx_execution_succeeded(finding_receipt), finding_receipt

    finding = contract.get_finding(args=["FND-00000001"]).call(
        transaction_hash_variant=TransactionHashVariant.LATEST_FINAL
    )
    assert finding["verdict"] in SUPPORTED_VERDICTS
    assert 0 <= finding["fidelity_score"] <= 100
    assert 0 <= finding["novelty_score"] <= 100
    assert finding["finalized"] is True

    totals = contract.get_totals().call(
        transaction_hash_variant=TransactionHashVariant.LATEST_FINAL
    )
    assert totals["threads"] == 1
    assert totals["findings"] == 1
