from django.db import models


# ==========================
# EMP MASTER (EXISTING TABLE)
# ==========================
class EmpMaster(models.Model):
    emp_id = models.CharField(max_length=20, primary_key=True)

    first_name = models.CharField(max_length=100)
    middle_name = models.CharField(max_length=100, null=True, blank=True)
    last_name = models.CharField(max_length=100)

    start_date = models.DateField(null=True, blank=True)
    end_date = models.DateField(null=True, blank=True)

    class Meta:
        db_table = "emp_master"
        managed = False


# ==========================
# EXTRA INFO TABLE
# ==========================
class EmpExtraInfo(models.Model):
    emp_id = models.CharField(max_length=20, unique=True)
    email = models.EmailField(unique=True)
    phone = models.CharField(max_length=10, unique=True)
    role = models.CharField(max_length=100)

    class Meta:
        db_table = "emp_extra_info"
        managed = False   # 🔥 IMPORTANT (table already exists)

    def __str__(self):
        return self.emp_id


# ==========================
# BANK INFO TABLE
# ==========================
class EmpBankInfo(models.Model):
    emp_bank_id = models.IntegerField(primary_key=True)
    emp_id = models.CharField(max_length=20)

    bank_acct_no = models.CharField(max_length=50)
    ifsc_code = models.CharField(max_length=20)
    branch_name = models.CharField(max_length=100)
    bank_name = models.CharField(max_length=100)

    class Meta:
        db_table = "emp_bank_info"
        managed = False


# ==========================
# COMPLIANCE TRACKER TABLE
# ==========================
class EmpComplianceTracker(models.Model):
    emp_compliance_tracker_id = models.IntegerField(primary_key=True)
    emp_id = models.CharField(max_length=20)

    comp_type = models.CharField(max_length=100)
    status = models.CharField(max_length=50)
    doc_url = models.CharField(max_length=255)

    class Meta:
        db_table = "emp_compliance_tracker"
        managed = False


# ==========================
# CTC INFO TABLE
# ==========================
class EmpCtcInfo(models.Model):
    emp_ctc_id = models.IntegerField(primary_key=True)
    emp_id = models.CharField(max_length=20)

    int_title = models.CharField(max_length=100)
    ext_title = models.CharField(max_length=100)

    main_level = models.IntegerField()
    sub_level = models.CharField(max_length=10)

    start_of_ctc = models.DateField()
    end_of_ctc = models.DateField(null=True, blank=True)

    ctc_amt = models.IntegerField()

    class Meta:
        db_table = "emp_ctc_info"
        managed = False