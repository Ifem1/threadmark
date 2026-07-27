import json
import os
import re
from urllib.parse import urlsplit, urlunsplit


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

THREAD_TITLE = "Verified GenLayer ecosystem developments"
THREAD_DESCRIPTION = (
    "Track primary-source developments that materially change how builders use "
    "GenLayer and GenVM."
)
THREAD_QUESTION = (
    "Which verified developments materially change the capabilities or "
    "operation of the GenLayer ecosystem?"
)
SOURCE_TYPES = ["OFFICIAL_ANNOUNCEMENT", "RESEARCH_PAPER", "REPOSITORY"]

SOURCE_BODY = (
    b"Official release notes confirm the GenVM capability, its release date, "
    b"the developer workflow, validator behavior, and the concrete builder "
    b"impact in enough detail for Threadmark adjudication."
)


def normalized_https_url(source_url: str) -> str:
    parts = urlsplit(source_url.strip())
    netloc = parts.netloc.lower()
    path = parts.path
    if path == "/" and not parts.query:
        path = ""
    return urlunsplit(("https", netloc, path, parts.query, ""))


def deploy_contract(direct_deploy, direct_vm, sender):
    direct_vm.sender = sender
    return direct_deploy(CONTRACT_PATH)


def address_hex(address: bytes) -> str:
    return f"0x{address.hex()}"


def create_thread(contract, *, reward_credits: int = 75, freshness_cutoff: str = "2025-01-01") -> int:
    return contract.create_thread(
        THREAD_TITLE,
        THREAD_DESCRIPTION,
        THREAD_QUESTION,
        "PROTOCOL_ECOSYSTEM",
        json.dumps(SOURCE_TYPES),
        freshness_cutoff,
        80,
        800,
        reward_credits,
    )


def decision(
    verdict: str = "ACCEPTED",
    *,
    fidelity: int = 94,
    novelty: int = 88,
    relevance: int = 92,
    information_value: int = 86,
    reason_code: str = "PRIMARY_SOURCE_CONFIRMED",
    reason: str = "The primary source directly supports the submitted claims.",
    confidence_bps: int = 9200,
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
            "confidence_bps": confidence_bps,
        }
    )


def mock_adjudication(
    direct_vm,
    source_url: str,
    llm_decision: str,
    *,
    body: bytes = SOURCE_BODY,
    status: int = 200,
) -> None:
    direct_vm.mock_web(
        re.escape(source_url),
        {
            "method": "GET",
            "status": status,
            "body": body,
        },
    )
    direct_vm.mock_llm(
        "adjudicating a proposed contribution to Threadmark",
        f"Threadmark adjudication result:\n{llm_decision}",
    )


def submit_finding(
    contract,
    *,
    thread_id: int = 1,
    source_url: str = "https://example.com/releases/genvm-capability",
    source_title: str = "GenVM capability release notes",
    source_type: str = "OFFICIAL_ANNOUNCEMENT",
    publication_date: str = "2026-07-01",
    summary: str = (
        "The release introduces a concrete GenVM capability and documents how "
        "builders can use it in production contracts with validator consensus."
    ),
    key_claims=None,
    why_new: str = (
        "No accepted mark in this thread records this newly published capability "
        "or its builder-facing workflow."
    ),
) -> int:
    return contract.submit_finding(
        thread_id,
        source_url,
        source_title,
        source_type,
        publication_date,
        summary,
        json.dumps(
            key_claims
            or [
                "The capability is included in the published release.",
                "The release documents its intended builder workflow.",
            ]
        ),
        why_new,
    )


def submit_correction(
    contract,
    *,
    thread_id: int = 1,
    related_mark_id: int,
    source_url: str,
    source_title: str = "Correction to the GenVM capability release notes",
    source_type: str = "OFFICIAL_ANNOUNCEMENT",
    publication_date: str = "2026-07-02",
    summary: str = (
        "The follow-up release corrects the earlier capability description and "
        "provides the authoritative replacement behavior for builders."
    ),
    key_claims=None,
    why_new: str = (
        "This primary-source correction supersedes a specific accepted mark and "
        "changes the recorded implementation detail."
    ),
) -> int:
    return contract.submit_correction(
        thread_id,
        related_mark_id,
        source_url,
        source_title,
        source_type,
        publication_date,
        summary,
        json.dumps(
            key_claims
            or [
                "The follow-up explicitly corrects the earlier release note.",
                "The replacement behavior is described by the primary source.",
            ]
        ),
        why_new,
    )
