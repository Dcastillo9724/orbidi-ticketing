def test_health_check(client):
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}

def test_protected_route_without_token(client):
    response = client.get("/api/tickets/")
    assert response.status_code == 401

def test_protected_route_with_invalid_token(client):
    response = client.get(
        "/api/tickets/",
        headers={"Authorization": "Bearer invalid-token"}
    )
    assert response.status_code == 401