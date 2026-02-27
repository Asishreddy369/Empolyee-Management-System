from rest_framework import serializers
from .models import EmpMaster, EmpExtraInfo


class EmpMasterSerializer(serializers.ModelSerializer):
    class Meta:
        model = EmpMaster
        fields = "__all__"


class EmpExtraSerializer(serializers.ModelSerializer):
    class Meta:
        model = EmpExtraInfo
        fields = "__all__"