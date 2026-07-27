import json
import os
import re


if os.name == "nt":
    # genlayer-test 0.29.2 unlinks an fd-0 backing file while it is still open,
    # which is valid on POSIX but raises WinError 32 on Windows. Feed the exact
    # same encoded GenVM message through a pipe until the upstream loader is
    # made Windows-safe.
    from gltest.direct import loader as direct_loader

    def _inject_message_to_fd0_windows(vm) -> None:
        from genlayer.py import calldata
        from genlayer.py.types import Address

        sender_addr = Address(vm.sender) if isinstance(vm.sender, bytes) else vm.sender
        contract_addr = (
            Address(vm._contract_address)
            if isinstance(vm._contract_address, bytes)
            else vm._contract_address
        )
        origin_addr = Address(vm.origin) if isinstance(vm.origin, bytes) else vm.origin
        encoded = calldata.encode(
            {
                "contract_address": contract_addr,
                "sender_address": sender_addr,
                "origin_address": origin_addr,
                "stack": [],
                "value": vm._value,
                "datetime": vm._datetime,
                "is_init": False,
                "chain_id": vm._chain_id,
                "entry_kind": 0,
                "entry_data": b"",
                "entry_stage_data": None,
            }
        )

        read_fd, write_fd = os.pipe()
        try:
            os.write(write_fd, encoded)
        finally:
            os.close(write_fd)
        vm._original_stdin_fd = os.dup(0)
        try:
            os.dup2(read_fd, 0)
        finally:
            os.close(read_fd)

    direct_loader._inject_message_to_fd0 = _inject_message_to_fd0_windows


CONTRACT_PATH = "contracts/threadmark_knowledge.py"


def create_thread(contract, *, reward_credits: int = 75) -> None:
    contract.create_thread(
        "Verified GenLayer ecosystem developments",
        "Track primary-source developments that materially change how builders use GenLayer and GenVM.",
        "Which verified developments materially change the capabilities or operation of the GenLayer ecosystem?",
        "Protocol research",
        json.dumps(
            [
                "The source must contain a concrete GenLayer development.",
                "The submitted claims must be directly supported by the source.",
            ]
        ),
        json.dumps(["Pure opinion without a verifiable development."]),
        json.dumps(["OFFICIAL_ANNOUNCEMENT", "RESEARCH_PAPER", "REPOSITORY"]),
        365,
        80,
        800,
        reward_credits,
        "2030-12-31",
    )


def decision(
    verdict: str = "ACCEPTED",
    *,
    fidelity: int = 94,
    novelty: int = 88,
    relevance: int = 92,
    information_value: int = 86,
    reason_code: str = "PRIMARY_SOURCE_CONFIRMED",
    reason: str = "The primary source directly supports the submitted claims and adds a material development.",
) -> str:
    return json.dumps(
        {
            "verdict": verdict,
            "fidelity_score": fidelity,
            "novelty_score": novelty,
            "relevance_score": relevance,
            "information_value_score": information_value,
            "reason_code": reason_code,
            "reason": reason,
        }
    )


def mock_adjudication(direct_vm, source_url: str, llm_decision: str) -> None:
    direct_vm.mock_web(
        re.escape(source_url),
        {
            "method": "GET",
            "status": 200,
            "body": "Official release notes confirm the capability, its release date, and its builder impact.",
        },
    )
    direct_vm.mock_llm(r".*adjudicating one contribution to Threadmark.*", llm_decision)


def submit_finding(
    contract,
    *,
    source_url: str = "https://example.com/releases/genvm-capability",
    source_title: str = "GenVM capability release notes",
    related_mark_id: str = "",
) -> None:
    contract.submit_finding(
        "THR-000001",
        source_url,
        source_title,
        "2026-07-01",
        "OFFICIAL_ANNOUNCEMENT",
        "The release introduces a concrete GenVM capability and documents how builders can use it in production contracts.",
        json.dumps(
            [
                "The capability is included in the published release.",
                "The release documents its intended builder workflow.",
            ]
        ),
        "No accepted mark in this thread records this newly published capability or its builder-facing workflow.",
        related_mark_id,
    )


def submit_correction(
    contract,
    *,
    source_url: str,
    supersedes_mark_id: str,
) -> None:
    contract.submit_correction(
        "THR-000001",
        source_url,
        "Correction to the GenVM capability release notes",
        "2026-07-02",
        "OFFICIAL_ANNOUNCEMENT",
        "The follow-up release corrects the earlier capability description and provides the authoritative replacement behavior.",
        json.dumps(
            [
                "The follow-up explicitly corrects the earlier release note.",
                "The replacement behavior is described by the primary source.",
            ]
        ),
        "This primary-source correction supersedes a specific accepted mark and changes the recorded implementation detail.",
        supersedes_mark_id,
    )
