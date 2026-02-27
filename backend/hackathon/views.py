from rest_framework.decorators import api_view
from rest_framework.response import Response
from datetime import date, datetime

from .models import EmpMaster, EmpExtraInfo


# ======================================
# GET EMP MASTER LIST
# ======================================
@api_view(["GET"])
def emp_master_list(request):

    data = list(EmpMaster.objects.all().values(
        "emp_id",
        "first_name",
        "middle_name",
        "last_name",
        "start_date",
        "end_date"
    ))

    # Keep employee IDs in serial numeric order for consistent UI display.
    def _sort_key(row):
        try:
            return (0, int(row.get("emp_id")))
        except (TypeError, ValueError):
            return (1, str(row.get("emp_id", "")))

    data.sort(key=_sort_key)

    return Response(data)


# ======================================
# ADD EMPLOYEE
# ======================================
@api_view(["POST"])
def add_employee(request):

    data = request.data

    emp_id = data.get("emp_id")
    first_name = data.get("first_name")
    middle_name = data.get("middle_name")
    last_name = data.get("last_name")

    email = data.get("email")
    phone = data.get("phone")
    role = data.get("role")

    # ===== BASIC VALIDATION =====
    if not emp_id or not first_name or not last_name:
        return Response(
            {"error": "Emp ID, First Name and Last Name required"},
            status=400
        )

    # ===== DUPLICATE CHECK =====
    if EmpMaster.objects.filter(emp_id=emp_id).exists():
        return Response({"error": "Employee ID already exists"}, status=400)

    if EmpExtraInfo.objects.filter(email=email).exists():
        return Response({"error": "Email already exists"}, status=400)

    if EmpExtraInfo.objects.filter(phone=phone).exists():
        return Response({"error": "Phone already exists"}, status=400)

    # ===== SAVE EMP MASTER =====
    EmpMaster.objects.create(
        emp_id=emp_id,
        first_name=first_name,
        middle_name=middle_name,
        last_name=last_name,
        start_date=date.today()
    )

    # ===== SAVE EXTRA INFO =====
    EmpExtraInfo.objects.create(
        emp_id=emp_id,
        email=email,
        phone=phone,
        role=role
    )

    return Response({"message": "Employee Added Successfully"})
# ======================================
# UPDATE EMPLOYEE
# ======================================
@api_view(["PUT"])
def update_employee(request, emp_id):

    data = request.data

    try:
        emp = EmpMaster.objects.get(emp_id=emp_id)
    except EmpMaster.DoesNotExist:
        return Response({"error": "Employee not found"}, status=404)

    emp.first_name = data.get("first_name", emp.first_name)
    emp.middle_name = data.get("middle_name", emp.middle_name)
    emp.last_name = data.get("last_name", emp.last_name)

    emp.save()

    # update extra table
    extra = EmpExtraInfo.objects.filter(emp_id=emp_id).first()
    if extra:
        extra.email = data.get("email", extra.email)
        extra.phone = data.get("phone", extra.phone)
        extra.role = data.get("role", extra.role)
        extra.save()

    return Response({"message": "Employee Updated"})


# ======================================
# DEACTIVATE EMPLOYEE
# ======================================
@api_view(["DELETE"])
def deactivate_employee(request, emp_id):

    try:
        emp = EmpMaster.objects.get(emp_id=emp_id)
    except EmpMaster.DoesNotExist:
        return Response({"error": "Employee not found"}, status=404)

    raw_end_date = request.data.get("end_date")

    if raw_end_date:
        try:
            parsed_date = datetime.strptime(raw_end_date, "%Y-%m-%d").date()
        except ValueError:
            return Response({"error": "end_date must be in YYYY-MM-DD format"}, status=400)
        emp.end_date = parsed_date
    else:
        emp.end_date = date.today()

    emp.save()

    return Response({"message": "Employee Deactivated"})
from rest_framework.decorators import api_view
from rest_framework.response import Response

from .models import (
    EmpMaster,
    EmpBankInfo,
    EmpComplianceTracker,
    EmpCtcInfo
)

@api_view(["GET"])
def employee_profile(request, emp_id):

    master = EmpMaster.objects.filter(emp_id=emp_id).values().first()
    extra = EmpExtraInfo.objects.filter(emp_id=emp_id).values().first()
    bank = EmpBankInfo.objects.filter(emp_id=emp_id).values().first()
    compliance = list(
        EmpComplianceTracker.objects.filter(emp_id=emp_id).order_by("emp_compliance_tracker_id").values()
    )
    ctc = list(
        EmpCtcInfo.objects.filter(emp_id=emp_id).order_by("start_of_ctc").values()
    )

    expected_docs = ["PAN", "AADHAAR", "BANK"]
    present_types = {str(r.get("comp_type", "")).strip().upper() for r in compliance}
    missing_docs = [doc for doc in expected_docs if doc not in present_types]
    pending_rows = [
        r
        for r in compliance
        if str(r.get("status", "")).strip().lower() in {"pending", "in review"}
    ]

    return Response({
        "master": master,
        "extra": extra,
        "bank": bank,
        "compliance": compliance,
        "ctc": ctc,
        "pending_summary": {
            "expected_docs": expected_docs,
            "missing_docs": missing_docs,
            "pending_verifications": len(pending_rows),
            "total_docs": len(compliance),
            "completed_docs": max(0, len(compliance) - len(pending_rows)),
        },
    })


@api_view(["POST"])
def add_compliance_document(request, emp_id):
    comp_type = request.data.get("comp_type")
    doc_url = request.data.get("doc_url", "")
    status = request.data.get("status", "Pending")

    if not comp_type:
        return Response({"error": "comp_type is required"}, status=400)

    max_id_row = EmpComplianceTracker.objects.order_by("-emp_compliance_tracker_id").values(
        "emp_compliance_tracker_id"
    ).first()
    next_id = 1 if not max_id_row else int(max_id_row["emp_compliance_tracker_id"]) + 1

    EmpComplianceTracker.objects.create(
        emp_compliance_tracker_id=next_id,
        emp_id=emp_id,
        comp_type=comp_type,
        status=status,
        doc_url=doc_url or ""
    )

    return Response(
        {
            "message": "Document record added to Team6 database",
            "emp_compliance_tracker_id": next_id,
            "stored_in_db": True,
        }
    )


@api_view(["POST"])
def add_ctc_change(request, emp_id):
    int_title = request.data.get("int_title")
    ext_title = request.data.get("ext_title", "")
    main_level = request.data.get("main_level")
    sub_level = request.data.get("sub_level")
    ctc_amt = request.data.get("ctc_amt")
    start_raw = request.data.get("start_of_ctc")
    end_raw = request.data.get("end_of_ctc")

    if not int_title or not main_level or not sub_level or not ctc_amt or not start_raw:
        return Response(
            {"error": "int_title, main_level, sub_level, ctc_amt, and start_of_ctc are required"},
            status=400,
        )

    try:
        start_date = datetime.strptime(start_raw, "%Y-%m-%d").date()
        end_date = datetime.strptime(end_raw, "%Y-%m-%d").date() if end_raw else None
        ctc_amt_int = int(ctc_amt)
        main_level_int = int(main_level)
    except ValueError:
        return Response({"error": "Invalid numeric/date value format"}, status=400)

    if end_date and end_date < start_date:
        return Response({"error": "end_of_ctc cannot be before start_of_ctc"}, status=400)

    existing_rows = list(
        EmpCtcInfo.objects.filter(emp_id=emp_id).values("start_of_ctc", "end_of_ctc")
    )

    new_end = end_date or date.max
    for row in existing_rows:
        row_start = row.get("start_of_ctc")
        row_end = row.get("end_of_ctc") or date.max
        if row_start and max(start_date, row_start) <= min(new_end, row_end):
            return Response({"error": "CTC date range overlaps existing entry"}, status=400)

    max_id_row = (
        EmpCtcInfo.objects.order_by("-emp_ctc_id").values("emp_ctc_id").first()
    )
    next_id = 1 if not max_id_row else int(max_id_row["emp_ctc_id"]) + 1

    EmpCtcInfo.objects.create(
        emp_ctc_id=next_id,
        emp_id=emp_id,
        int_title=int_title,
        ext_title=ext_title,
        main_level=main_level_int,
        sub_level=sub_level,
        start_of_ctc=start_date,
        end_of_ctc=end_date,
        ctc_amt=ctc_amt_int,
    )

    return Response(
        {
            "message": "CTC/Role change added to Team6 database",
            "emp_ctc_id": next_id,
            "stored_in_db": True,
        }
    )


@api_view(["PUT"])
def update_compliance_status(request, tracker_id):
    status = request.data.get("status")
    if not status:
        return Response({"error": "status is required"}, status=400)

    try:
        row = EmpComplianceTracker.objects.get(emp_compliance_tracker_id=tracker_id)
    except EmpComplianceTracker.DoesNotExist:
        return Response({"error": "Compliance record not found"}, status=404)

    row.status = status
    row.save()
    return Response({"message": "Verification status updated"})


@api_view(["GET"])
def compliance_dashboard(request):
    expected_docs = ["PAN", "AADHAAR", "BANK"]

    employees = list(
        EmpMaster.objects.all().values("emp_id", "first_name", "last_name", "end_date")
    )
    compliance_rows = list(
        EmpComplianceTracker.objects.all().values("emp_id", "comp_type", "status")
    )

    compliance_by_emp = {}
    for row in compliance_rows:
        compliance_by_emp.setdefault(row["emp_id"], []).append(row)

    pending_count = 0
    employees_with_missing_docs = 0
    employees_fully_compliant = 0
    employee_compliance_list = []

    for emp in employees:
        emp_rows = compliance_by_emp.get(emp["emp_id"], [])
        present_types = {str(r.get("comp_type", "")).strip().upper() for r in emp_rows}
        missing_docs = [doc for doc in expected_docs if doc not in present_types]

        pending_for_emp = sum(
            1
            for r in emp_rows
            if str(r.get("status", "")).strip().lower() in {"pending", "in review"}
        )
        pending_count += pending_for_emp

        if missing_docs:
            employees_with_missing_docs += 1

        is_fully_compliant = len(missing_docs) == 0 and pending_for_emp == 0 and len(emp_rows) > 0
        if is_fully_compliant:
            employees_fully_compliant += 1

        employee_compliance_list.append(
            {
                "emp_id": emp["emp_id"],
                "name": f'{emp.get("first_name", "")} {emp.get("last_name", "")}'.strip(),
                "is_active": emp["end_date"] is None,
                "missing_docs": missing_docs,
                "pending_verifications": pending_for_emp,
                "total_docs": len(emp_rows),
            }
        )

    return Response(
        {
            "metrics": {
                "total_employees": len(employees),
                "employees_with_missing_docs": employees_with_missing_docs,
                "pending_verification_count": pending_count,
                "employees_fully_compliant": employees_fully_compliant,
            },
            "expected_docs": expected_docs,
            "employee_compliance_list": employee_compliance_list,
        }
    )


@api_view(["GET"])
def alerts_reminders(request):
    expected_docs = ["PAN", "AADHAAR", "BANK"]

    employees = list(
        EmpMaster.objects.all().values("emp_id", "first_name", "last_name", "end_date")
    )
    compliance_rows = list(
        EmpComplianceTracker.objects.all().values("emp_id", "comp_type", "status")
    )

    compliance_by_emp = {}
    for row in compliance_rows:
        compliance_by_emp.setdefault(row["emp_id"], []).append(row)

    alerts = []
    for emp in employees:
        if emp["end_date"] is not None:
            continue

        emp_rows = compliance_by_emp.get(emp["emp_id"], [])
        present_types = {str(r.get("comp_type", "")).strip().upper() for r in emp_rows}
        missing_docs = [doc for doc in expected_docs if doc not in present_types]
        pending_rows = [
            r
            for r in emp_rows
            if str(r.get("status", "")).strip().lower() in {"pending", "in review"}
        ]

        if missing_docs:
            alerts.append(
                {
                    "emp_id": emp["emp_id"],
                    "name": f'{emp.get("first_name", "")} {emp.get("last_name", "")}'.strip(),
                    "type": "MISSING_DOCUMENTS",
                    "severity": "HIGH",
                    "message": f'Missing documents: {", ".join(missing_docs)}',
                    "count": len(missing_docs),
                }
            )

        if pending_rows:
            alerts.append(
                {
                    "emp_id": emp["emp_id"],
                    "name": f'{emp.get("first_name", "")} {emp.get("last_name", "")}'.strip(),
                    "type": "PENDING_VERIFICATION",
                    "severity": "MEDIUM",
                    "message": f'{len(pending_rows)} compliance document(s) pending verification',
                    "count": len(pending_rows),
                }
            )

    return Response(
        {
            "metrics": {
                "total_alerts": len(alerts),
                "high_alerts": len([a for a in alerts if a["severity"] == "HIGH"]),
                "medium_alerts": len([a for a in alerts if a["severity"] == "MEDIUM"]),
            },
            "alerts": alerts,
        }
    )


@api_view(["GET"])
def headcount_report(request):
    employees = list(
        EmpMaster.objects.all().values(
            "emp_id",
            "first_name",
            "last_name",
            "start_date",
            "end_date",
        )
    )

    total_count = len(employees)
    active_count = len([e for e in employees if e["end_date"] is None])
    exited_count = total_count - active_count

    report_rows = []
    for e in employees:
        report_rows.append(
            {
                "emp_id": e["emp_id"],
                "name": f'{e.get("first_name", "")} {e.get("last_name", "")}'.strip(),
                "start_date": e.get("start_date"),
                "end_date": e.get("end_date"),
                "status": "ACTIVE" if e.get("end_date") is None else "EXITED",
            }
        )

    return Response(
        {
            "metrics": {
                "total_count": total_count,
                "active_count": active_count,
                "exited_count": exited_count,
            },
            "report_rows": report_rows,
        }
    )


@api_view(["GET"])
def joiners_leavers_report(request):
    start_raw = request.query_params.get("start_date")
    end_raw = request.query_params.get("end_date")

    today = date.today()
    if end_raw:
        try:
            end_date = datetime.strptime(end_raw, "%Y-%m-%d").date()
        except ValueError:
            return Response({"error": "end_date must be in YYYY-MM-DD format"}, status=400)
    else:
        end_date = today

    if start_raw:
        try:
            start_date = datetime.strptime(start_raw, "%Y-%m-%d").date()
        except ValueError:
            return Response({"error": "start_date must be in YYYY-MM-DD format"}, status=400)
    else:
        start_date = shift_month_start(end_date.replace(day=1), -5)

    if start_date > end_date:
        return Response({"error": "start_date cannot be after end_date"}, status=400)

    employees = list(EmpMaster.objects.all().values("start_date", "end_date"))

    month_cursor = start_date.replace(day=1)
    end_month = end_date.replace(day=1)
    month_rows = []

    while month_cursor <= end_month:
        month_key = month_cursor.strftime("%Y-%m")

        joiners = 0
        leavers = 0
        for e in employees:
            s_date = e.get("start_date")
            e_date = e.get("end_date")
            if s_date and s_date.strftime("%Y-%m") == month_key and start_date <= s_date <= end_date:
                joiners += 1
            if e_date and e_date.strftime("%Y-%m") == month_key and start_date <= e_date <= end_date:
                leavers += 1

        month_rows.append(
            {
                "month": month_key,
                "joiners_count": joiners,
                "leavers_count": leavers,
            }
        )
        month_cursor = shift_month_start(month_cursor, 1)

    return Response(
        {
            "filters": {
                "start_date": start_date,
                "end_date": end_date,
            },
            "summary": {
                "total_joiners": sum(r["joiners_count"] for r in month_rows),
                "total_leavers": sum(r["leavers_count"] for r in month_rows),
                "months_count": len(month_rows),
            },
            "rows": month_rows,
        }
    )


def shift_month_start(month_date, delta):
    year = month_date.year
    month = month_date.month + delta
    while month > 12:
        month -= 12
        year += 1
    while month < 1:
        month += 12
        year -= 1
    return date(year, month, 1)


@api_view(["GET"])
def ctc_level_distribution(request):
    ctc_rows = list(
        EmpCtcInfo.objects.all().values(
            "emp_id",
            "ctc_amt",
            "main_level",
            "start_of_ctc",
            "end_of_ctc",
        )
    )

    latest_by_emp = {}
    for row in ctc_rows:
        emp = row.get("emp_id")
        if not emp:
            continue
        existing = latest_by_emp.get(emp)
        if existing is None:
            latest_by_emp[emp] = row
            continue

        # Prefer current record (no end date), else latest start date.
        row_is_current = row.get("end_of_ctc") is None
        existing_is_current = existing.get("end_of_ctc") is None
        if row_is_current and not existing_is_current:
            latest_by_emp[emp] = row
            continue
        if row_is_current == existing_is_current:
            row_start = row.get("start_of_ctc")
            existing_start = existing.get("start_of_ctc")
            if row_start and (not existing_start or row_start > existing_start):
                latest_by_emp[emp] = row

    selected_rows = list(latest_by_emp.values())
    salary_bands = [
        {"label": "Below 5L", "min": 0, "max": 499999, "count": 0},
        {"label": "5L - 10L", "min": 500000, "max": 999999, "count": 0},
        {"label": "10L - 20L", "min": 1000000, "max": 1999999, "count": 0},
        {"label": "20L+", "min": 2000000, "max": None, "count": 0},
    ]
    level_counts = {}
    total_ctc = 0
    valid_ctc_count = 0

    for row in selected_rows:
        ctc_amt = int(row.get("ctc_amt") or 0)
        level = row.get("main_level")

        if ctc_amt > 0:
            total_ctc += ctc_amt
            valid_ctc_count += 1

        for band in salary_bands:
            if band["max"] is None and ctc_amt >= band["min"]:
                band["count"] += 1
                break
            if band["max"] is not None and band["min"] <= ctc_amt <= band["max"]:
                band["count"] += 1
                break

        level_key = f"Level {level}" if level is not None else "Level Unknown"
        level_counts[level_key] = level_counts.get(level_key, 0) + 1

    level_rows = [
        {"level": k, "count": v}
        for k, v in sorted(level_counts.items(), key=lambda item: item[0])
    ]

    return Response(
        {
            "metrics": {
                "employees_with_ctc": len(selected_rows),
                "avg_ctc": int(total_ctc / valid_ctc_count) if valid_ctc_count else 0,
                "salary_bands_count": len(salary_bands),
            },
            "salary_band_distribution": [
                {"band": b["label"], "count": b["count"]} for b in salary_bands
            ],
            "level_distribution": level_rows,
        }
    )


@api_view(["GET"])
def compliance_status_report(request):
    status_filter = (request.query_params.get("status") or "ALL").strip().lower()
    type_filter = (request.query_params.get("comp_type") or "ALL").strip().lower()

    expected_docs = ["PAN", "AADHAAR", "BANK"]
    employees = list(EmpMaster.objects.all().values("emp_id", "first_name", "last_name"))
    compliance_rows = list(
        EmpComplianceTracker.objects.all().values(
            "emp_compliance_tracker_id",
            "emp_id",
            "comp_type",
            "status",
            "doc_url",
        )
    )

    emp_name_map = {e["emp_id"]: f'{e.get("first_name", "")} {e.get("last_name", "")}'.strip() for e in employees}

    filtered = []
    for row in compliance_rows:
        row_status = str(row.get("status") or "").strip().lower()
        row_type = str(row.get("comp_type") or "").strip().lower()

        if status_filter != "all" and row_status != status_filter:
            continue
        if type_filter != "all" and row_type != type_filter:
            continue

        filtered.append(
            {
                "tracker_id": row["emp_compliance_tracker_id"],
                "emp_id": row["emp_id"],
                "employee_name": emp_name_map.get(row["emp_id"], ""),
                "comp_type": row.get("comp_type") or "-",
                "status": row.get("status") or "Pending",
                "doc_url": row.get("doc_url") or "",
                "is_pending_or_non_compliant": str(row.get("status") or "").strip().lower()
                in {"pending", "in review", "non-compliant"},
            }
        )

    compliance_by_emp = {}
    for row in compliance_rows:
        compliance_by_emp.setdefault(row["emp_id"], []).append(row)

    for emp in employees:
        emp_rows = compliance_by_emp.get(emp["emp_id"], [])
        present_types = {str(r.get("comp_type") or "").strip().upper() for r in emp_rows}
        missing_docs = [doc for doc in expected_docs if doc not in present_types]

        for missing_doc in missing_docs:
            row_status = "non-compliant"
            row_type = missing_doc.lower()
            if status_filter != "all" and row_status != status_filter:
                continue
            if type_filter != "all" and row_type != type_filter:
                continue

            filtered.append(
                {
                    "tracker_id": f"missing-{emp['emp_id']}-{missing_doc}",
                    "emp_id": emp["emp_id"],
                    "employee_name": emp_name_map.get(emp["emp_id"], ""),
                    "comp_type": missing_doc,
                    "status": "NON-COMPLIANT",
                    "doc_url": "",
                    "is_pending_or_non_compliant": True,
                }
            )

    available_types = sorted(set(expected_docs) | {
        str(r.get("comp_type") or "").strip().upper() for r in compliance_rows if str(r.get("comp_type") or "").strip()
    })
    available_statuses = sorted(
        {str(r.get("status") or "").strip() for r in compliance_rows if str(r.get("status") or "").strip()}
        | {"NON-COMPLIANT"}
    )

    return Response(
        {
            "filters": {
                "status": status_filter.upper() if status_filter != "all" else "ALL",
                "comp_type": type_filter.upper() if type_filter != "all" else "ALL",
            },
            "available_statuses": available_statuses,
            "available_comp_types": available_types,
            "summary": {
                "total_records": len(filtered),
                "pending_or_non_compliant_count": len(
                    [r for r in filtered if r["is_pending_or_non_compliant"]]
                ),
            },
            "rows": filtered,
        }
    )
