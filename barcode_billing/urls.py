from django.contrib import admin
from django.urls import include, path

urlpatterns = [
    path("admin/products/", include(("products.urls", "products"), namespace="products")),
    path("billing/", include(("billing.urls", "billing"), namespace="billing")),
    path("api/", include(("products.api_urls", "api"), namespace="api")),
    path("admin/", admin.site.urls),
]
