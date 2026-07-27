import json
import re

import pytest

from conftest import (
    SOURCE_TYPES,
    THREAD_TITLE,
    address_hex,
    create_thread,
    decision,
    deploy_contract,
    mock_adjudication,
    normalized_https_url,
    submit_correction,
    submit_finding,
)


def make_thread(direct_vm, direct_deploy, direct_alice, *, reward_credits=75):
    contract = deploy_contract(direct_deploy, direct_vm, direct_alice)
    assert create_thread(contract, reward_credits=reward_credits) == 1
    return contract


def accepted_finding(contract, direct_vm, contributor, *, url="https://example.com/releases/genvm-capability"):
    direct_vm.sender = contributor
    mock_adjudication(direct_vm, normalized_https_url(url), decision())
    assert submit_finding(contract, source_url=url) == 1
    return contract.get_finding(1)


def test_admin_is_deployer(direct_vm, direct_deploy, direct_alice):
    contract = deploy_contract(direct_deploy, direct_vm, direct_alice)
    assert contract.get_admin().lower() == address_hex(direct_alice)


def test_create_thread_returns_integer_id_and_shape(direct_vm, direct_deploy, direct_alice):
    contract = make_thread(direct_vm, direct_deploy, direct_alice)
    thread = contract.get_thread(1)
    assert thread["threadId"] == 1
    assert thread["title"] == THREAD_TITLE
    assert thread["curator"].lower() == address_hex(direct_alice)
    assert thread["status"] == "OPEN"
    assert thread["acceptedSourceTypes"] == SOURCE_TYPES
    assert thread["createdAt"] == 0


def test_get_threads_paginates_from_one_based_start(direct_vm, direct_deploy, direct_alice):
    contract = make_thread(direct_vm, direct_deploy, direct_alice)
    create_thread(contract, reward_credits=80)
    create_thread(contract, reward_credits=85)
    assert [item["threadId"] for item in contract.get_threads(1, 2)] == [1, 2]
    assert [item["threadId"] for item in contract.get_threads(3, 2)] == [3]
    assert contract.get_threads(4, 10) == []


def test_get_threads_start_zero_is_first_page(direct_vm, direct_deploy, direct_alice):
    contract = make_thread(direct_vm, direct_deploy, direct_alice)
    assert contract.get_threads(0, 10)[0]["threadId"] == 1


def test_get_threads_rejects_invalid_page_size(direct_vm, direct_deploy, direct_alice):
    contract = make_thread(direct_vm, direct_deploy, direct_alice)
    with direct_vm.expect_revert("Invalid page size"):
        contract.get_threads(1, 0)
    with direct_vm.expect_revert("Invalid page size"):
        contract.get_threads(1, 51)


def test_close_and_reopen_thread_by_curator(direct_vm, direct_deploy, direct_alice):
    contract = make_thread(direct_vm, direct_deploy, direct_alice)
    contract.close_thread(1)
    assert contract.get_thread(1)["status"] == "CLOSED"
    contract.reopen_thread(1)
    assert contract.get_thread(1)["status"] == "OPEN"


def test_admin_can_close_curated_thread(direct_vm, direct_deploy, direct_alice, direct_bob):
    contract = make_thread(direct_vm, direct_deploy, direct_alice)
    direct_vm.sender = direct_bob
    create_thread(contract)
    direct_vm.sender = direct_alice
    contract.close_thread(2)
    assert contract.get_thread(2)["status"] == "CLOSED"


def test_non_curator_non_admin_cannot_close_thread(direct_vm, direct_deploy, direct_alice, direct_bob, direct_charlie):
    contract = make_thread(direct_vm, direct_deploy, direct_alice)
    direct_vm.sender = direct_charlie
    with direct_vm.expect_revert("Only curator or admin can close thread"):
        contract.close_thread(1)


def test_cannot_submit_to_closed_thread(direct_vm, direct_deploy, direct_alice, direct_bob):
    contract = make_thread(direct_vm, direct_deploy, direct_alice)
    contract.close_thread(1)
    direct_vm.sender = direct_bob
    with direct_vm.expect_revert("Thread is closed"):
        submit_finding(contract)


def test_curator_cannot_submit_to_own_thread(direct_vm, direct_deploy, direct_alice):
    contract = make_thread(direct_vm, direct_deploy, direct_alice)
    with direct_vm.expect_revert("A curator cannot earn credits from their own thread"):
        submit_finding(contract)


@pytest.mark.parametrize(
    ("source_url", "message"),
    [
        ("ftp://example.com/release", "sourceUrl must use https://"),
        ("http://127.0.0.1/internal", "sourceUrl must use https://"),
        ("https://127.0.0.1/internal", "Private or local source hosts are not allowed"),
        ("https://192.168.1.8/internal", "Private or local source hosts are not allowed"),
        ("https://user:secret@example.com/release", "sourceUrl user information is not allowed"),
        ("https://[::1]/internal", "IPv6 source hosts are not supported"),
    ],
)
def test_rejects_unsafe_source_urls(direct_vm, direct_deploy, direct_alice, direct_bob, source_url, message):
    contract = make_thread(direct_vm, direct_deploy, direct_alice)
    direct_vm.sender = direct_bob
    with direct_vm.expect_revert(message):
        submit_finding(contract, source_url=source_url)
    assert contract.get_protocol_stats()["findingCount"] == 0


def test_rejects_source_type_not_allowed_by_thread(direct_vm, direct_deploy, direct_alice, direct_bob):
    contract = make_thread(direct_vm, direct_deploy, direct_alice)
    direct_vm.sender = direct_bob
    with direct_vm.expect_revert("Source type is not accepted by this thread"):
        submit_finding(contract, source_type="BLOG")


def test_rejects_bad_claims_json(direct_vm, direct_deploy, direct_alice, direct_bob):
    contract = make_thread(direct_vm, direct_deploy, direct_alice)
    direct_vm.sender = direct_bob
    with direct_vm.expect_revert("keyClaimsJson must be valid JSON"):
        contract.submit_finding(
            1,
            "https://example.com/releases/claims",
            "Claims source",
            "OFFICIAL_ANNOUNCEMENT",
            "2026-07-01",
            "This summary is long enough to satisfy the minimum summary length for this research thread.",
            "{not-json",
            "This source adds a new primary-source implementation detail.",
        )


def test_rejects_stale_publication_date(direct_vm, direct_deploy, direct_alice, direct_bob):
    contract = make_thread(direct_vm, direct_deploy, direct_alice)
    direct_vm.sender = direct_bob
    with direct_vm.expect_revert("Source publication date is older"):
        submit_finding(contract, publication_date="2024-12-31")


def test_accepted_finding_becomes_mark_and_awards_credits(direct_vm, direct_deploy, direct_alice, direct_bob):
    contract = make_thread(direct_vm, direct_deploy, direct_alice, reward_credits=125)
    finding = accepted_finding(contract, direct_vm, direct_bob)
    assert finding["findingId"] == 1
    assert finding["threadId"] == 1
    assert finding["submissionKind"] == "FINDING"
    assert finding["accepted"] is True
    assert finding["adjudicated"] is True
    assert finding["pointsAwarded"] == 125
    assert finding["adjudication"]["verdict"] == "ACCEPTED"
    assert finding["adjudication"]["fidelityScore"] == 94
    assert contract.get_thread_accepted_marks(1, 1, 10) == [finding]
    assert contract.get_thread(1)["acceptedCount"] == 1


def test_contributor_profile_after_acceptance(direct_vm, direct_deploy, direct_alice, direct_bob):
    contract = make_thread(direct_vm, direct_deploy, direct_alice, reward_credits=125)
    accepted_finding(contract, direct_vm, direct_bob)
    profile = contract.get_contributor(address_hex(direct_bob))
    assert profile["registered"] is True
    assert profile["credits"] == 125
    assert profile["submittedCount"] == 1
    assert profile["acceptedCount"] == 1
    assert profile["rejectedCount"] == 0
    assert profile["averageInformationValue"] == 86
    assert contract.get_contributors(1, 10) == [profile]


def test_contributor_findings_pagination(direct_vm, direct_deploy, direct_alice, direct_bob):
    contract = make_thread(direct_vm, direct_deploy, direct_alice)
    first = accepted_finding(contract, direct_vm, direct_bob, url="https://example.com/releases/one")
    direct_vm.clear_mocks()
    mock_adjudication(direct_vm, "https://example.com/releases/two", decision("LOW_SIGNAL", information_value=20))
    assert submit_finding(contract, source_url="https://example.com/releases/two") == 2
    assert contract.get_contributor_findings(address_hex(direct_bob), 1, 1) == [first]
    assert contract.get_contributor_findings(address_hex(direct_bob), 2, 2)[0]["findingId"] == 2


def test_rejected_finding_is_stored_but_not_a_mark(direct_vm, direct_deploy, direct_alice, direct_bob):
    contract = make_thread(direct_vm, direct_deploy, direct_alice)
    direct_vm.sender = direct_bob
    url = "https://example.com/releases/opinion-only"
    mock_adjudication(
        direct_vm,
        url,
        decision("LOW_SIGNAL", fidelity=75, novelty=18, relevance=70, information_value=15),
    )
    submit_finding(contract, source_url=url)
    finding = contract.get_finding(1)
    assert finding["accepted"] is False
    assert finding["pointsAwarded"] == 0
    assert finding["adjudication"]["verdict"] == "LOW_SIGNAL"
    assert contract.get_thread_accepted_marks(1, 1, 10) == []
    assert contract.get_contributor(address_hex(direct_bob))["rejectedCount"] == 1


def test_acceptance_policy_downgrades_low_scored_accepted_verdict(direct_vm, direct_deploy, direct_alice, direct_bob):
    contract = make_thread(direct_vm, direct_deploy, direct_alice)
    direct_vm.sender = direct_bob
    url = "https://example.com/releases/low-novelty"
    mock_adjudication(direct_vm, url, decision("ACCEPTED", novelty=20))
    submit_finding(contract, source_url=url)
    finding = contract.get_finding(1)
    assert finding["accepted"] is False
    assert finding["adjudication"]["verdict"] == "DUPLICATE"
    assert finding["adjudication"]["reasonCode"] == "NOVELTY_BELOW_THRESHOLD"


def test_exact_duplicate_prevention_uses_normalized_url(direct_vm, direct_deploy, direct_alice, direct_bob):
    contract = make_thread(direct_vm, direct_deploy, direct_alice)
    url = "https://Example.com/releases/item#details"
    accepted_finding(contract, direct_vm, direct_bob, url=url)
    duplicate = contract.check_exact_source_duplicate(1, "https://example.com/releases/item")
    assert duplicate == {
        "duplicate": True,
        "acceptedFindingId": 1,
        "normalizedSourceUrl": "https://example.com/releases/item",
    }
    with direct_vm.expect_revert("This source URL already has an accepted mark"):
        submit_finding(contract, source_url="https://example.com/releases/item")
    assert contract.get_protocol_stats()["findingCount"] == 1


def test_duplicate_check_for_unknown_url_is_false(direct_vm, direct_deploy, direct_alice):
    contract = make_thread(direct_vm, direct_deploy, direct_alice)
    assert contract.check_exact_source_duplicate(1, "https://example.com/new") == {
        "duplicate": False,
        "acceptedFindingId": 0,
        "normalizedSourceUrl": "https://example.com/new",
    }


def test_correction_requires_related_mark_id(direct_vm, direct_deploy, direct_alice, direct_bob):
    contract = make_thread(direct_vm, direct_deploy, direct_alice)
    direct_vm.sender = direct_bob
    with direct_vm.expect_revert("relatedMarkId is required"):
        contract.submit_correction(
            1,
            0,
            "https://example.com/releases/correction",
            "Correction",
            "OFFICIAL_ANNOUNCEMENT",
            "2026-07-02",
            "This correction summary is long enough to pass the thread minimum summary length.",
            json.dumps(["The correction updates the earlier source."]),
            "The correction changes an accepted mark.",
        )


def test_correction_requires_accepted_mark(direct_vm, direct_deploy, direct_alice, direct_bob):
    contract = make_thread(direct_vm, direct_deploy, direct_alice)
    direct_vm.sender = direct_bob
    url = "https://example.com/releases/rejected"
    mock_adjudication(direct_vm, url, decision("LOW_SIGNAL", information_value=20))
    submit_finding(contract, source_url=url)
    direct_vm.clear_mocks()
    with direct_vm.expect_revert("A correction must reference an accepted knowledge mark"):
        submit_correction(contract, related_mark_id=1, source_url="https://example.com/releases/correction")


def test_accepted_correction_links_to_mark(direct_vm, direct_deploy, direct_alice, direct_bob):
    contract = make_thread(direct_vm, direct_deploy, direct_alice)
    accepted_finding(contract, direct_vm, direct_bob, url="https://example.com/releases/original")
    direct_vm.clear_mocks()
    url = "https://example.com/releases/correction"
    mock_adjudication(direct_vm, url, decision(reason_code="PRIMARY_SOURCE_CORRECTION"))
    assert submit_correction(contract, related_mark_id=1, source_url=url) == 2
    correction = contract.get_finding(2)
    assert correction["submissionKind"] == "CORRECTION"
    assert correction["relatedMarkId"] == 1
    assert correction["accepted"] is True
    assert contract.get_thread(1)["correctionCount"] == 1
    assert contract.get_contributor(address_hex(direct_bob))["acceptedCorrectionCount"] == 1


def test_fetch_failure_records_unverifiable_without_awarding_points(direct_vm, direct_deploy, direct_alice, direct_bob):
    contract = make_thread(direct_vm, direct_deploy, direct_alice)
    direct_vm.sender = direct_bob
    url = "https://example.com/releases/missing"
    direct_vm.mock_web(re.escape(url), {"method": "GET", "status": 404, "body": b"not found"})
    submit_finding(contract, source_url=url)
    finding = contract.get_finding(1)
    assert finding["accepted"] is False
    assert finding["adjudication"]["verdict"] == "UNVERIFIABLE"
    assert finding["adjudication"]["evidenceStatus"] == "EMPTY_SOURCE"
    assert contract.get_protocol_stats()["acceptedMarkCount"] == 0


def test_empty_source_records_unverifiable(direct_vm, direct_deploy, direct_alice, direct_bob):
    contract = make_thread(direct_vm, direct_deploy, direct_alice)
    direct_vm.sender = direct_bob
    url = "https://example.com/releases/empty"
    mock_adjudication(direct_vm, url, decision(), body=b"")
    submit_finding(contract, source_url=url)
    assert contract.get_finding(1)["adjudication"]["reasonCode"] == "SOURCE_EMPTY"


def test_malformed_llm_output_becomes_needs_more_evidence(direct_vm, direct_deploy, direct_alice, direct_bob):
    contract = make_thread(direct_vm, direct_deploy, direct_alice)
    direct_vm.sender = direct_bob
    url = "https://example.com/releases/bad-adjudication"
    mock_adjudication(direct_vm, url, "not json at all")
    submit_finding(contract, source_url=url)
    finding = contract.get_finding(1)
    assert finding["accepted"] is False
    assert finding["adjudication"]["verdict"] == "NEEDS_MORE_EVIDENCE"
    assert finding["adjudication"]["evidenceStatus"] == "FETCHED"


def test_validator_accepts_equivalent_decision(direct_vm, direct_deploy, direct_alice, direct_bob):
    contract = make_thread(direct_vm, direct_deploy, direct_alice)
    accepted_finding(contract, direct_vm, direct_bob)
    direct_vm.clear_mocks()
    mock_adjudication(direct_vm, "https://example.com/releases/genvm-capability", decision(fidelity=90, novelty=84))
    assert direct_vm.run_validator() is True


def test_validator_rejects_group_mismatch(direct_vm, direct_deploy, direct_alice, direct_bob):
    contract = make_thread(direct_vm, direct_deploy, direct_alice)
    accepted_finding(contract, direct_vm, direct_bob)
    direct_vm.clear_mocks()
    mock_adjudication(
        direct_vm,
        "https://example.com/releases/genvm-capability",
        decision("DUPLICATE", novelty=8, information_value=20),
    )
    assert direct_vm.run_validator() is False


def test_validator_rejects_score_delta_above_tolerance(direct_vm, direct_deploy, direct_alice, direct_bob):
    contract = make_thread(direct_vm, direct_deploy, direct_alice)
    accepted_finding(contract, direct_vm, direct_bob)
    direct_vm.clear_mocks()
    mock_adjudication(direct_vm, "https://example.com/releases/genvm-capability", decision(fidelity=40))
    assert direct_vm.run_validator() is False


def test_protocol_stats_counters(direct_vm, direct_deploy, direct_alice, direct_bob):
    contract = make_thread(direct_vm, direct_deploy, direct_alice, reward_credits=90)
    accepted_finding(contract, direct_vm, direct_bob)
    stats = contract.get_protocol_stats()
    assert stats["network"] == "studionet"
    assert stats["chainId"] == 61999
    assert stats["threadCount"] == 1
    assert stats["openThreadCount"] == 1
    assert stats["findingCount"] == 1
    assert stats["acceptedMarkCount"] == 1
    assert stats["contributorCount"] == 1
    assert stats["totalCreditsAwarded"] == 90
    assert stats["rewardUnit"] == "KNOWLEDGE_CREDITS"


def test_contract_config_exposes_limits_and_verdicts(direct_vm, direct_deploy, direct_alice):
    contract = deploy_contract(direct_deploy, direct_vm, direct_alice)
    config = contract.get_contract_config()
    assert config["name"] == "ThreadmarkKnowledge"
    assert config["usesRealGenRewards"] is False
    assert config["maxPageSize"] == 50
    assert "ACCEPTED" in config["acceptedVerdicts"]


def test_paused_blocks_thread_creation_and_submission(direct_vm, direct_deploy, direct_alice, direct_bob):
    contract = make_thread(direct_vm, direct_deploy, direct_alice)
    contract.set_paused(True)
    with direct_vm.expect_revert("Threadmark is temporarily paused"):
        create_thread(contract)
    direct_vm.sender = direct_bob
    with direct_vm.expect_revert("Threadmark is temporarily paused"):
        submit_finding(contract)
    direct_vm.sender = direct_alice
    contract.set_paused(False)
    assert contract.get_protocol_stats()["paused"] is False


def test_only_admin_can_pause(direct_vm, direct_deploy, direct_alice, direct_bob):
    contract = make_thread(direct_vm, direct_deploy, direct_alice)
    direct_vm.sender = direct_bob
    with direct_vm.expect_revert("Caller is not admin"):
        contract.set_paused(True)


def test_transfer_admin_changes_admin_and_permissions(direct_vm, direct_deploy, direct_alice, direct_bob):
    contract = make_thread(direct_vm, direct_deploy, direct_alice)
    contract.transfer_admin(address_hex(direct_bob))
    assert contract.get_admin().lower() == address_hex(direct_bob)
    with direct_vm.expect_revert("Caller is not admin"):
        contract.set_paused(True)
    direct_vm.sender = direct_bob
    contract.set_paused(True)
    assert contract.get_protocol_stats()["paused"] is True


def test_transfer_admin_rejects_zero_address(direct_vm, direct_deploy, direct_alice):
    contract = make_thread(direct_vm, direct_deploy, direct_alice)
    with direct_vm.expect_revert("newAdmin cannot be zero address"):
        contract.transfer_admin("0x0000000000000000000000000000000000000000")
