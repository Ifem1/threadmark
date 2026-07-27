import json
import re

import pytest

from conftest import (
    CONTRACT_PATH,
    create_thread,
    decision,
    mock_adjudication,
    submit_correction,
    submit_finding,
)


def deploy(direct_deploy, direct_vm, sender):
    direct_vm.sender = sender
    return direct_deploy(CONTRACT_PATH)


def address_hex(address: bytes) -> str:
    return f"0x{address.hex()}"


def test_thread_lifecycle_and_curator_access(direct_vm, direct_deploy, direct_alice, direct_bob):
    contract = deploy(direct_deploy, direct_vm, direct_alice)
    create_thread(contract)

    thread = contract.get_thread("THR-000001")
    assert thread["title"] == "Verified GenLayer ecosystem developments"
    assert thread["curator"].lower() == address_hex(direct_alice)
    assert thread["status"] == "OPEN"
    assert thread["accepted_source_types"] == [
        "OFFICIAL_ANNOUNCEMENT",
        "RESEARCH_PAPER",
        "REPOSITORY",
    ]
    assert contract.get_totals() == {
        "threads": 1,
        "findings": 0,
        "accepted_marks": 0,
        "contributors": 0,
        "activities": 1,
    }

    direct_vm.sender = direct_bob
    with direct_vm.expect_revert("only the curator"):
        contract.close_thread("THR-000001")

    direct_vm.sender = direct_alice
    contract.close_thread("THR-000001")
    assert contract.get_thread("THR-000001")["status"] == "CLOSED"
    assert contract.get_activity_page(0, 10)[-1]["type"] == "THREAD_CLOSED"


@pytest.mark.parametrize(
    ("source_url", "message"),
    [
        ("ftp://example.com/release", "must use HTTP or HTTPS"),
        ("http://127.0.0.1/internal", "host is not allowed"),
        ("http://192.168.1.8/internal", "host is not allowed"),
        ("https://user:secret@example.com/release", "host is invalid"),
    ],
)
def test_rejects_unsafe_source_urls(
    direct_vm,
    direct_deploy,
    direct_alice,
    source_url,
    message,
):
    contract = deploy(direct_deploy, direct_vm, direct_alice)
    create_thread(contract)
    with direct_vm.expect_revert(message):
        submit_finding(contract, source_url=source_url)
    assert contract.get_totals()["findings"] == 0


def test_accepted_finding_becomes_a_mark_and_awards_credits(
    direct_vm,
    direct_deploy,
    direct_alice,
):
    contract = deploy(direct_deploy, direct_vm, direct_alice)
    create_thread(contract, reward_credits=125)
    source_url = "https://example.com/releases/genvm-capability"
    mock_adjudication(direct_vm, source_url, decision())

    submit_finding(contract, source_url=source_url)

    finding = contract.get_finding("FND-00000001")
    assert finding["verdict"] == "ACCEPTED"
    assert finding["finalized"] is True
    assert finding["reward_credits"] == 125
    assert finding["fidelity_score"] == 94
    assert finding["relation"] == "NEW_DEVELOPMENT"
    assert contract.get_thread_marks("THR-000001", 0, 10) == [finding]
    assert contract.get_marks_page(0, 10) == [finding]
    assert contract.get_thread("THR-000001")["accepted_count"] == 1

    profile = contract.get_contributor_profile(address_hex(direct_alice))
    assert profile["credits"] == 125
    assert profile["submitted_count"] == 1
    assert profile["accepted_count"] == 1
    assert profile["rejected_count"] == 0
    assert profile["average_information_value"] == 86
    assert contract.get_totals() == {
        "threads": 1,
        "findings": 1,
        "accepted_marks": 1,
        "contributors": 1,
        "activities": 3,
    }


def test_rejected_finding_is_auditable_but_not_a_mark(
    direct_vm,
    direct_deploy,
    direct_alice,
):
    contract = deploy(direct_deploy, direct_vm, direct_alice)
    create_thread(contract)
    source_url = "https://example.com/releases/opinion-only"
    rejected = decision(
        "LOW_SIGNAL",
        fidelity=75,
        novelty=18,
        relevance=70,
        information_value=15,
        reason_code="NO_MATERIAL_DEVELOPMENT",
        reason="The source is accessible but does not contain a material new development.",
    )
    mock_adjudication(direct_vm, source_url, rejected)

    submit_finding(contract, source_url=source_url)

    finding = contract.get_finding("FND-00000001")
    assert finding["verdict"] == "LOW_SIGNAL"
    assert finding["reward_credits"] == 0
    assert contract.get_thread_marks("THR-000001", 0, 10) == []
    assert contract.get_marks_page(0, 10) == []
    profile = contract.get_contributor_profile(address_hex(direct_alice))
    assert profile["credits"] == 0
    assert profile["rejected_count"] == 1
    assert contract.get_totals()["accepted_marks"] == 0


def test_exact_duplicate_uses_canonical_url_and_preserves_state(
    direct_vm,
    direct_deploy,
    direct_alice,
):
    contract = deploy(direct_deploy, direct_vm, direct_alice)
    create_thread(contract)
    source_url = "https://Example.com/releases/item?b=2&utm_source=mail&a=1#details"
    mock_adjudication(direct_vm, source_url, decision())
    submit_finding(contract, source_url=source_url)

    assert (
        contract.check_exact_source_duplicate("https://example.com/releases/item/?a=1&b=2&utm_campaign=x")
        == "FND-00000001"
    )
    with direct_vm.expect_revert("exact duplicate source already submitted"):
        submit_finding(
            contract,
            source_url="https://example.com/releases/item?a=1&b=2&utm_medium=social",
        )
    assert contract.get_totals()["findings"] == 1


def test_correction_requires_and_links_an_accepted_mark(
    direct_vm,
    direct_deploy,
    direct_alice,
):
    contract = deploy(direct_deploy, direct_vm, direct_alice)
    create_thread(contract)

    with direct_vm.expect_revert("correction must reference"):
        submit_correction(
            contract,
            source_url="https://example.com/releases/correction",
            supersedes_mark_id="",
        )

    first_url = "https://example.com/releases/original"
    mock_adjudication(direct_vm, first_url, decision())
    submit_finding(contract, source_url=first_url)

    direct_vm.clear_mocks()
    correction_url = "https://example.com/releases/correction"
    mock_adjudication(direct_vm, correction_url, decision(reason_code="PRIMARY_SOURCE_CORRECTION"))
    submit_correction(
        contract,
        source_url=correction_url,
        supersedes_mark_id="FND-00000001",
    )

    correction = contract.get_finding("FND-00000002")
    assert correction["relation"] == "CORRECTION"
    assert correction["related_mark_id"] == "FND-00000001"
    assert correction["verdict"] == "ACCEPTED"


def test_external_and_malformed_llm_failures_do_not_persist_partial_state(
    direct_vm,
    direct_deploy,
    direct_alice,
):
    contract = deploy(direct_deploy, direct_vm, direct_alice)
    create_thread(contract)
    source_url = "https://example.com/releases/missing"
    direct_vm.mock_web(
        re.escape(source_url),
        {"method": "GET", "status": 404, "body": "not found"},
    )
    with direct_vm.expect_revert("[EXTERNAL] source returned HTTP 404"):
        submit_finding(contract, source_url=source_url)
    assert contract.get_totals()["findings"] == 0

    direct_vm.clear_mocks()
    bad_url = "https://example.com/releases/bad-adjudication"
    direct_vm.mock_web(
        re.escape(bad_url),
        {"method": "GET", "status": 200, "body": "release evidence"},
    )
    direct_vm.mock_llm(
        r".*adjudicating one contribution to Threadmark.*",
        json.dumps({"verdict": "ACCEPTED", "reason": "Missing required scores."}),
    )
    with direct_vm.expect_revert("[LLM_ERROR]"):
        submit_finding(contract, source_url=bad_url)
    assert contract.get_totals()["findings"] == 0


def test_validator_rejects_substantive_disagreement(
    direct_vm,
    direct_deploy,
    direct_alice,
):
    contract = deploy(direct_deploy, direct_vm, direct_alice)
    create_thread(contract)
    source_url = "https://example.com/releases/validator-check"
    mock_adjudication(direct_vm, source_url, decision())
    submit_finding(contract, source_url=source_url)

    direct_vm.clear_mocks()
    validator_decision = decision(
        "DUPLICATE",
        fidelity=91,
        novelty=8,
        relevance=90,
        information_value=20,
        reason_code="SEMANTIC_DUPLICATE",
        reason="The evidence repeats an accepted mark and adds no substantive information.",
    )
    mock_adjudication(direct_vm, source_url, validator_decision)
    assert direct_vm.run_validator() is False


def test_pagination_bounds_are_enforced(direct_vm, direct_deploy, direct_alice):
    contract = deploy(direct_deploy, direct_vm, direct_alice)
    create_thread(contract)
    with direct_vm.expect_revert("offset cannot be negative"):
        contract.get_threads_page(-1, 10)
    with direct_vm.expect_revert("limit must be between 1 and 50"):
        contract.get_threads_page(0, 51)
