from django.urls import path
from .views import *

urlpatterns = [
    path("emp-master", emp_master_list),
    path("add-employee", add_employee),

    # NEW CRUD
    path("update-employee/<str:emp_id>", update_employee),
    path("deactivate-employee/<str:emp_id>", deactivate_employee),
    path("employee-profile/<str:emp_id>", employee_profile),
    path("compliance-document/<str:emp_id>", add_compliance_document),
    path("ctc-change/<str:emp_id>", add_ctc_change),
    path("compliance-document-status/<int:tracker_id>", update_compliance_status),
    path("compliance-dashboard", compliance_dashboard),
    path("alerts-reminders", alerts_reminders),
    path("headcount-report", headcount_report),
    path("joiners-leavers-report", joiners_leavers_report),
    path("ctc-level-distribution", ctc_level_distribution),
    path("compliance-status-report", compliance_status_report),
]
