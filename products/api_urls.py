from django.urls import path

from .views import ProductByBarcodeApiView

app_name = "api"

urlpatterns = [
    path("product/<str:barcode>/", ProductByBarcodeApiView.as_view(), name="product-by-barcode"),
]
