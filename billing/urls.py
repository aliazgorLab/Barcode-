from django.urls import path

from .views import BillingPageView, save_bill

app_name = "billing"

urlpatterns = [
    path("", BillingPageView.as_view(), name="page"),
    path("save/", save_bill, name="save"),
]
