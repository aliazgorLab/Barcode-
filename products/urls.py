from django.urls import path

from .views import ProductManagementView, product_delete

app_name = "products"

urlpatterns = [
    path("", ProductManagementView.as_view(), name="list"),
    path("<int:pk>/delete/", product_delete, name="delete"),
]
